import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { parse } from "yaml";

type Service = "players" | "gameplay" | "help";

interface Reference {
  $ref: string;
}

interface Body {
  content?: Record<string, { schema: object }>;
}

interface Operation {
  requestBody?: Body;
  responses: Record<string, Body | Reference>;
}

interface Contract {
  paths: Record<string, Record<string, Operation>>;
  components: { responses: Record<string, Body> };
}

/** Players and Gameplay publish in the domain package; Help publishes its own (ADR 0019). */
const CONTRACT_FOLDER =
  /^.*\/@pstephenwille\/go-game-(domain|help-bot)\/contracts\/(?=players|gameplay|help)/;
const SCHEMA_BASE = "https://contracts.example/";
const rawFiles = import.meta.glob<string>(
  [
    "/node_modules/@pstephenwille/go-game-domain/contracts/**/*.{json,yaml}",
    "/node_modules/@pstephenwille/go-game-help-bot/contracts/**/*.{json,yaml}",
  ],
  { eager: true, query: "?raw", import: "default" },
);
const files = new Map(
  Object.entries(rawFiles).map(([path, text]) => [
    path.replace(CONTRACT_FOLDER, ""),
    text,
  ]),
);
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats.default(ajv);
for (const [path, text] of files) {
  if (path.endsWith(".json")) ajv.addSchema(JSON.parse(text), schemaUrl(path));
}

function schemaUrl(path: string): string {
  return new URL(path, SCHEMA_BASE).href;
}

function read(path: string): string {
  const text = files.get(path);
  if (!text) throw new Error(`The domain package has no contract ${path}`);
  return text;
}

const contracts: Record<Service, Contract> = {
  players: parse(read("players/openapi.yaml")),
  gameplay: parse(read("gameplay/openapi.yaml")),
  help: parse(read("help/openapi.yaml")),
};
const { channels } = parse(read("gameplay/asyncapi.yaml"));
const { messages } = channels.game;

const compiled = new Map<object, ValidateFunction>();

function assertValid(service: Service, schema: object, value: unknown): void {
  const $id = schemaUrl(`${service}/inline-${compiled.size}`);
  const validate = compiled.get(schema) ?? ajv.compile({ ...schema, $id });
  compiled.set(schema, validate);
  if (!validate(value)) {
    throw new Error(
      `${JSON.stringify(value)} breaks the ${service} contract: ${ajv.errorsText(validate.errors)}`,
    );
  }
}

function findOperation(
  service: Service,
  method: string,
  path: string,
): Operation {
  for (const [template, operations] of Object.entries(
    contracts[service].paths,
  )) {
    const pattern = new RegExp(`^${template.replaceAll(/\{\w+\}/g, "[^/]+")}$`);
    const operation = operations[method.toLowerCase()];
    if (pattern.test(path) && operation) return operation;
  }
  throw new Error(`The ${service} contract has no ${method} ${path}`);
}

export function assertRequest(
  service: Service,
  method: string,
  path: string,
  body: unknown,
): void {
  const { requestBody } = findOperation(service, method, path);
  const schema = requestBody?.content?.["application/json"].schema;
  if (schema) assertValid(service, schema, body);
}

export function assertResponse(
  service: Service,
  method: string,
  path: string,
  status: number,
  body: unknown,
): void {
  const contract = contracts[service];
  const response = findOperation(service, method, path).responses[status];
  if (!response) {
    throw new Error(`${method} ${path} never answers ${status}`);
  }
  const { content = {} } =
    "$ref" in response
      ? contract.components.responses[response.$ref.split("/").at(-1) ?? ""]
      : response;
  for (const { schema } of Object.values(content)) {
    assertValid(service, schema, body);
  }
}

export function assertEvent(event: { type: string }): void {
  assertValid("gameplay", messages[event.type].payload, event);
}

export function assertNotification(notification: object): void {
  assertValid(
    "gameplay",
    channels.notifications.messages.Notification.payload,
    notification,
  );
}
