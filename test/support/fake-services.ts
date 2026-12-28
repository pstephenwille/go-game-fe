import { vi } from "vitest";
import type { Settings } from "../../src/settings.ts";
import { assertEvent, assertRequest, assertResponse } from "./contracts.ts";
import { FakeConnection } from "./fake-connection.ts";

const HOSTS = {
  "players.test": "players",
  "gameplay.test": "gameplay",
  "help.test": "help",
} as const;

type Service = (typeof HOSTS)[keyof typeof HOSTS];

export const FAKE_SETTINGS: Settings = {
  playersApiUrl: "https://players.test",
  gameplayApiUrl: "https://gameplay.test",
  helpApiUrl: "https://help.test",
  gameplayWebsocketUrl: "wss://live.test",
  userPoolId: "us-east-1_test",
  webClientId: "test-client",
  notificationPublicKey: "test-key",
};

const JSON_MEDIA_TYPE = "application/json";
const NO_CONTENT = 204;
const FIRST_ERROR_STATUS = 400;
/** What the services send for every refusal, as the contracts say. */
const PROBLEM_MEDIA_TYPE = "application/problem+json";

interface Answer {
  status: number;
  body: object;
}

interface ReceivedRequest {
  name: string;
  query: string;
  body: unknown;
  authorization: string | null;
  browserId: string | null;
}

/** When the tests' pending Challenges were created, as Players records it. */
export const CHALLENGE_CREATED_AT = "2026-12-14T09:00:00.000Z";

export function problem(status: number, code: string): Answer {
  return { status, body: { title: code, status, code } };
}

/** Stands in for Players, Gameplay and Help, and holds both sides to the contracts. */
export class FakeServices {
  readonly requests: ReceivedRequest[] = [];
  readonly connections: FakeConnection[] = [];
  acceptsConnections = true;
  private isEngineBroken = false;
  /** Lets the site send what a Player mistyped, which breaks the contract. */
  allowBadRequests = false;
  private readonly answers = new Map<string, Answer>([
    ["GET /games", { status: 200, body: { games: [] } }],
    ["GET /challenges", { status: 200, body: { challenges: [] } }],
    ["GET /rematches", { status: 200, body: { rematches: [] } }],
  ]);
  private readonly unexplainedAnswers = new Map<string, Response>();
  private readonly held = new Map<string, Promise<void>>();
  private connectionsAnswered = Promise.resolve();

  constructor() {
    const connections = this.connections;
    const acceptsConnections = () => this.acceptsConnections;
    const answered = () => this.connectionsAnswered;
    vi.stubGlobal(
      "WebSocket",
      class extends FakeConnection {
        constructor(url: string) {
          super(url, acceptsConnections(), answered());
          connections.push(this);
        }
      },
    );
    const realFetch = window.fetch.bind(window);
    vi.stubGlobal(
      "fetch",
      (input: RequestInfo | URL, options?: RequestInit) => {
        const request = new Request(input, options);
        if (new URL(request.url).origin !== location.origin) {
          return this.respond(request);
        }
        return this.isEngineBroken && request.url.includes(".wasm")
          ? Promise.reject(new TypeError("Failed to fetch"))
          : realFetch(request);
      },
    );
  }

  answer(request: string, { status, body }: Answer): void {
    this.answers.set(request, { status, body });
  }

  /** Answers a request the way something in front of a service does, such as a firewall, without a problem the site can read. */
  answerWithoutProblem(request: string, status: number, mediaType?: string) {
    const page = new TextEncoder().encode("<h1>Request blocked</h1>");
    const headers = mediaType ? { "content-type": mediaType } : undefined;
    this.unexplainedAnswers.set(
      request,
      new Response(page, { status, headers }),
    );
  }

  /** Makes a request fail, as when the service can't be reached. */
  breakRequest(request: string): void {
    this.answers.delete(request);
  }

  /** Makes loading the rules engine fail, unless an earlier test in the same file loaded it. */
  breakEngine(): void {
    this.isEngineBroken = true;
  }

  /** Delays the answer to each new connection until the returned function is called. */
  holdConnections(): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.connectionsAnswered = promise;
    return resolve;
  }

  /** Delays the reply to a request until the returned function is called. */
  hold(request: string): () => void {
    const { promise, resolve } = Promise.withResolvers<void>();
    this.held.set(request, promise);
    return () => {
      this.held.delete(request);
      resolve();
    };
  }

  received(name: string): ReceivedRequest[] {
    return this.requests.filter((request) => request.name === name);
  }

  announce(event: { type: string; [field: string]: unknown }): void {
    assertEvent(event);
    for (const connection of this.connections) connection.receive(event);
  }

  dropConnections(): void {
    for (const connection of this.connections) connection.close();
  }

  private async respond(request: Request): Promise<Response> {
    const { host, pathname, search } = new URL(request.url);
    const service: Service | undefined = HOSTS[host as keyof typeof HOSTS];
    if (!service) throw new Error(`Nothing is at ${request.url}`);

    const name = `${request.method} ${pathname}`;
    const text = await request.text();
    const requestBody = text ? JSON.parse(text) : undefined;
    const requestMediaType = request.headers.get("content-type");
    if (text && requestMediaType !== JSON_MEDIA_TYPE) {
      throw new Error(`${name} was sent as ${requestMediaType}, not as JSON`);
    }
    if (!this.allowBadRequests) {
      assertRequest(service, request.method, pathname, requestBody);
    }
    this.requests.push({
      name,
      query: search,
      body: requestBody,
      authorization: request.headers.get("authorization"),
      browserId: request.headers.get("help-browser-id"),
    });

    const unexplainedAnswer = this.unexplainedAnswers.get(name);
    if (unexplainedAnswer) return unexplainedAnswer.clone();
    const answer = this.answers.get(name);
    if (!answer) throw new Error(`No answer was set for ${name}`);
    const { status, body } = answer;
    assertResponse(service, request.method, pathname, status, body);
    await this.held.get(name);
    if (status === NO_CONTENT) return new Response(null, { status });
    const mediaType =
      status >= FIRST_ERROR_STATUS ? PROBLEM_MEDIA_TYPE : JSON_MEDIA_TYPE;
    return new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": mediaType },
    });
  }
}
