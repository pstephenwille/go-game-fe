import { Amplify } from "aws-amplify";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { amplifySettings } from "../src/settings.ts";
import {
  CHALLENGE_CREATED_AT,
  FAKE_SETTINGS,
  FakeServices,
} from "./support/fake-services.ts";
import { LOADING, openPageAs, player, VISITOR } from "./support/open-page.tsx";
import { usePhoneScreen } from "./support/screens.ts";

const challengeId = crypto.randomUUID();
const creator = crypto.randomUUID();
const challengePath = `/challenges/${challengeId}`;

const signInButton = () => page.getByRole("button", { name: "Sign in" });
const friendsLink = () => page.getByLabelText("Link for your friend");

beforeEach(() => {
  Amplify.configure(amplifySettings(FAKE_SETTINGS));
  new FakeServices().answer(`GET ${challengePath}`, {
    status: 200,
    body: {
      challengeId,
      status: "pending",
      boardSize: 9,
      creatorPlayerId: creator,
      createdAt: CHALLENGE_CREATED_AT,
    },
  });
});

test("a visitor who follows a link is asked to sign in, at the same address", async () => {
  const app = await openPageAs(VISITOR, challengePath);

  await expect.element(signInButton()).toBeVisible();
  await expect.element(friendsLink()).not.toBeInTheDocument();
  expect(app.path()).toBe(challengePath);
});

test("a visitor who signs in sees the page they came for", async () => {
  const app = await openPageAs(VISITOR, challengePath);
  await expect.element(signInButton()).toBeVisible();

  await app.become(player(creator));

  await expect.element(friendsLink()).toBeVisible();
  await expect.element(signInButton()).not.toBeInTheDocument();
});

test("a Player who signs out is asked to sign in", async () => {
  const app = await openPageAs(player(creator), challengePath);
  await expect.element(friendsLink()).toBeVisible();

  await app.become(VISITOR);

  await expect.element(signInButton()).toBeVisible();
  await expect.element(friendsLink()).not.toBeInTheDocument();
});

test("no one is asked to sign in before the site knows whether they have", async () => {
  await openPageAs(LOADING, challengePath);

  await expect.element(page.getByText("Loading…")).toBeVisible();
  await expect.element(signInButton()).not.toBeInTheDocument();
  await expect.element(friendsLink()).not.toBeInTheDocument();
});

test("a visitor without an account can create one with an email address", async () => {
  await openPageAs(VISITOR, challengePath);

  await page.getByRole("tab", { name: "Create Account" }).click();

  await expect.element(page.getByLabelText("Email")).toBeVisible();
});

test("the nav menu stays in view while a visitor is asked to sign in", async () => {
  await usePhoneScreen();

  await openPageAs(VISITOR, challengePath);

  await expect.element(signInButton()).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Menu" }))
    .toBeInViewport();
  const { scrollWidth, clientWidth } = document.documentElement;
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
