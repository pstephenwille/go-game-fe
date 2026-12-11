const NO_CONTENT = 204;
const NETWORK_RETRIES = 3;
const PROBLEM_MEDIA_TYPES = ["application/problem+json", "application/json"];

/** Why a service refused a request, as a code to act on. */
export class ServiceProblem extends Error {
  readonly code: string;

  constructor(code: string) {
    super(`The service refused the request: ${code}`);
    this.code = code;
  }
}

export function isProblem(error: unknown, code: string): boolean {
  return error instanceof ServiceProblem && error.code === code;
}

/** Whether to repeat a request, which a service that refused it would refuse again. */
export function retryUnlessRefused(
  failureCount: number,
  failure: unknown,
): boolean {
  return !(failure instanceof ServiceProblem) && failureCount < NETWORK_RETRIES;
}

async function readProblemCode(response: Response): Promise<string> {
  const mediaType = response.headers.get("content-type")?.split(";")[0] ?? "";
  if (!PROBLEM_MEDIA_TYPES.includes(mediaType)) return "unknown";
  const { code }: { code?: string } = await response.json();
  return code ?? "unknown";
}

export type SendRequest = (
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  body?: object,
) => Promise<unknown>;

export function createSender(
  apiUrl: string,
  identityToken: () => Promise<string>,
): SendRequest {
  return async (method, path, body) => {
    const response = await fetch(apiUrl + path, {
      method,
      headers: {
        authorization: `Bearer ${await identityToken()}`,
        "content-type": "application/json",
      },
      body: body && JSON.stringify(body),
    });
    if (response.status === NO_CONTENT) return undefined;
    if (response.ok) return response.json();
    if (response.status >= 500) {
      throw new Error(`The service answered ${response.status}`);
    }
    throw new ServiceProblem(await readProblemCode(response));
  };
}
