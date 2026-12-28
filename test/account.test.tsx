import { Amplify } from "aws-amplify";
import { signOut } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render, renderHook } from "vitest-browser-react";
import { useSignedInAccount } from "../src/accounts/use-signed-in-account.ts";
import { App } from "../src/app.tsx";
import { amplifySettings } from "../src/settings.ts";
import { FAKE_SETTINGS, FakeServices } from "./support/fake-services.ts";
import { skipWaits, stopSkippingWaits } from "./support/waits.ts";

const playerId = crypto.randomUUID();
const email = "player@example.com";
const ONE_HOUR_IN_SECONDS = 3600;

function ShowAccount() {
  const { account } = useSignedInAccount(FAKE_SETTINGS);
  return account.status === "player"
    ? `player ${account.services.playerId} ${account.services.email}`
    : account.status;
}

function fakeToken(claims: object, secondsLeft: number): string {
  const expiresAt = Math.floor(Date.now() / 1000) + secondsLeft;
  const parts = [{ alg: "none" }, { exp: expiresAt, ...claims }];
  return [...parts.map((part) => btoa(JSON.stringify(part))), "unsigned"].join(
    ".",
  );
}

/** Stores what Cognito's library does when someone signs in. */
function storeSignIn({ secondsLeft = ONE_HOUR_IN_SECONDS } = {}): void {
  const prefix = `CognitoIdentityServiceProvider.${FAKE_SETTINGS.webClientId}`;
  localStorage.setItem(`${prefix}.LastAuthUser`, "someone");
  localStorage.setItem(
    `${prefix}.someone.accessToken`,
    fakeToken({}, secondsLeft),
  );
  localStorage.setItem(
    `${prefix}.someone.idToken`,
    fakeToken({ playerId, email }, secondsLeft),
  );
  localStorage.setItem(`${prefix}.someone.refreshToken`, "refresh-token");
}

/** A sign-in is renewed about once an hour, which needs Cognito. */
function storeSignInDueForRenewal(): void {
  storeSignIn({ secondsLeft: -1 });
}

function loseConnection(): void {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("Failed to fetch");
  });
}

/** Updates the page before returning, so a test can tell that nothing changed. */
function failToRefreshSignIn(error: DOMException): void {
  flushSync(() =>
    Hub.dispatch("auth", { event: "tokenRefresh_failure", data: { error } }),
  );
}

async function expectAccount(text: string): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

beforeEach(() => {
  Amplify.configure(amplifySettings(FAKE_SETTINGS));
});

afterEach(() => {
  localStorage.clear();
});

test("the site doesn't say who someone is until it has read their sign-in", async () => {
  storeSignIn();
  const statuses: string[] = [];

  await renderHook(() => {
    const { account } = useSignedInAccount(FAKE_SETTINGS);
    statuses.push(account.status);
  });

  await expect.poll(() => statuses.at(-1)).toBe("player");
  expect(statuses[0]).toBe("loading");
  expect(statuses).not.toContain("visitor");
});

test("a Player's requests carry their sign-in", async () => {
  storeSignIn();
  const signInKey = `CognitoIdentityServiceProvider.${FAKE_SETTINGS.webClientId}.someone.idToken`;
  const signIn = localStorage.getItem(signInKey);
  const services = new FakeServices();
  const { result } = await renderHook(() => useSignedInAccount(FAKE_SETTINGS));
  await expect.poll(() => result.current.account.status).toBe("player");

  const { account } = result.current;
  if (account.status !== "player") throw new Error("No Player is signed in");
  await account.services.gameplay.readGames();

  expect(services.requests).toMatchObject([
    { name: "GET /games", authorization: `Bearer ${signIn}` },
  ]);
});

describe("When a sign-in is due for renewal, and the connection is lost", () => {
  beforeEach(() => {
    loseConnection();
    skipWaits();
  });

  afterEach(stopSkippingWaits);

  test("someone who opens the site is told that it didn't load", async () => {
    storeSignInDueForRenewal();
    const logError = vi.spyOn(console, "error").mockReturnValue();

    await render(<App settings={FAKE_SETTINGS} />);

    await expectAccount("The site didn't load. Reload the page.");
    expect(logError).toHaveBeenCalled();
  });

  test("a Player who already has the site open stays signed in, though their requests fail", async () => {
    storeSignIn();
    const { result } = await renderHook(() =>
      useSignedInAccount(FAKE_SETTINGS),
    );
    await expect.poll(() => result.current.account.status).toBe("player");
    const { account } = result.current;
    if (account.status !== "player") throw new Error("No Player is signed in");
    storeSignInDueForRenewal();
    const logError = vi.spyOn(console, "error").mockReturnValue();

    failToRefreshSignIn(new DOMException("Offline", "NetworkError"));
    await expect(account.services.gameplay.readGames()).rejects.toThrow(
      "network error",
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(logError).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({
      account: { status: "player" },
      hasFailed: false,
    });
  });
});

test("someone who has not signed in sees the site", async () => {
  await render(<App settings={FAKE_SETTINGS} />);

  await expect
    .element(page.getByRole("navigation", { name: "Main" }))
    .toBeVisible();
});

test("someone who has not signed in is a visitor", async () => {
  await render(<ShowAccount />);

  await expectAccount("visitor");
});

test("someone who signed in earlier is a Player", async () => {
  storeSignIn();

  await render(<ShowAccount />);

  await expectAccount(`player ${playerId} ${email}`);
});

test("a visitor who signs in becomes a Player", async () => {
  await render(<ShowAccount />);
  await expectAccount("visitor");

  storeSignIn();
  Hub.dispatch("auth", { event: "signedIn" });

  await expectAccount(`player ${playerId} ${email}`);
});

test("a Player who signs out becomes a visitor", async () => {
  storeSignIn();
  await render(<ShowAccount />);
  await expectAccount(`player ${playerId} ${email}`);

  await signOut();

  await expectAccount("visitor");
});

test("a Player whose sign-in has expired becomes a visitor", async () => {
  storeSignIn();
  await render(<ShowAccount />);
  await expectAccount(`player ${playerId} ${email}`);

  failToRefreshSignIn(new DOMException("Expired", "NotAuthorizedException"));

  await expectAccount("visitor");
});

test("a Player who loses their connection stays signed in", async () => {
  storeSignIn();
  await render(<ShowAccount />);
  await expectAccount(`player ${playerId} ${email}`);

  failToRefreshSignIn(new DOMException("Offline", "NetworkError"));

  await expectAccount(`player ${playerId} ${email}`);
});
