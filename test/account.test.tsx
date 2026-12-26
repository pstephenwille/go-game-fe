import { Amplify } from "aws-amplify";
import { signOut } from "aws-amplify/auth";
import { Hub } from "aws-amplify/utils";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { useSignedInAccount } from "../src/accounts/use-signed-in-account.ts";
import { amplifySettings } from "../src/settings.ts";
import { FAKE_SETTINGS } from "./support/fake-services.ts";

const playerId = crypto.randomUUID();
const email = "player@example.com";
const ONE_HOUR_IN_SECONDS = 3600;

function ShowAccount() {
  const account = useSignedInAccount(FAKE_SETTINGS);
  return account.status === "player"
    ? `player ${account.services.playerId} ${account.services.email}`
    : account.status;
}

function fakeToken(claims: object): string {
  const expiresAt = Math.floor(Date.now() / 1000) + ONE_HOUR_IN_SECONDS;
  const parts = [{ alg: "none" }, { exp: expiresAt, ...claims }];
  return [...parts.map((part) => btoa(JSON.stringify(part))), "unsigned"].join(
    ".",
  );
}

/** Stores what Cognito's library does when someone signs in. */
function storeSignIn(): void {
  const prefix = `CognitoIdentityServiceProvider.${FAKE_SETTINGS.webClientId}`;
  localStorage.setItem(`${prefix}.LastAuthUser`, "someone");
  localStorage.setItem(`${prefix}.someone.accessToken`, fakeToken({}));
  localStorage.setItem(
    `${prefix}.someone.idToken`,
    fakeToken({ playerId, email }),
  );
  localStorage.setItem(`${prefix}.someone.refreshToken`, "refresh-token");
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
