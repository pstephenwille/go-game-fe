import { Amplify } from "aws-amplify";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { RequireSignIn } from "../src/accounts/require-sign-in.tsx";
import { amplifySettings } from "../src/settings.ts";

beforeEach(() => {
  Amplify.configure(
    amplifySettings({
      userPoolId: "us-east-1_test",
      webClientId: "test-client",
    }),
  );
});

test("a signed-out visitor is asked to sign in, at the same address", async () => {
  history.replaceState(null, "", "/challenges/some-challenge");

  await render(<RequireSignIn>{() => <p>The page</p>}</RequireSignIn>);

  await expect
    .element(page.getByRole("button", { name: "Sign in" }))
    .toBeVisible();
  await expect.element(page.getByText("The page")).not.toBeInTheDocument();
  expect(location.pathname).toBe("/challenges/some-challenge");
});

test("a visitor without an account can create one with an email address", async () => {
  await render(<RequireSignIn>{() => <p>The page</p>}</RequireSignIn>);

  await page.getByRole("tab", { name: "Create Account" }).click();

  await expect.element(page.getByLabelText("Email")).toBeVisible();
});
