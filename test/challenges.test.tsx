import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const challengeId = crypto.randomUUID();
const gameId = crypto.randomUUID();
const challengePath = `/challenges/${challengeId}`;
const gamePath = `/games/${gameId}`;
const readChallenge = `GET ${challengePath}`;
const acceptChallenge = `POST ${challengePath}/acceptance`;
const creator = crypto.randomUUID();
const friend = crypto.randomUUID();
const pendingBody = { challengeId, status: "pending", boardSize: 9 };
const pending = {
  status: 200,
  body: { ...pendingBody, creatorPlayerId: creator },
};
const friendsPending = {
  status: 200,
  body: { ...pendingBody, creatorPlayerId: friend },
};
const accepted = {
  status: 200,
  body: {
    challengeId,
    status: "accepted",
    boardSize: 9,
    gameId,
    color: "black",
  },
};

let services: FakeServices;

beforeEach(() => {
  services = new FakeServices();
  services.answer(`GET ${gamePath}`, problem(404, "game-not-found"));
});

test("challenging a friend gives a link to send them", async () => {
  services.answer("POST /challenges", { ...pending, status: 201 });
  services.answer(readChallenge, pending);
  const app = await openPage("/", creator);

  await page.getByRole("button", { name: "Challenge a friend" }).click();

  await expect
    .element(page.getByLabelText("Link for your friend"))
    .toHaveValue(location.origin + challengePath);
  await expect
    .element(page.getByText("Waiting for your friend to accept…"))
    .toBeVisible();
  expect(app.path()).toBe(challengePath);
  expect(services.requests[0].authorization).toBe("Bearer identity-token");
  expect(services.received("POST /challenges")[0].body).toEqual({
    boardSize: 9,
  });
});

test("the Game opens when the friend accepts", async () => {
  services.answer(readChallenge, pending);
  const app = await openPage(challengePath, creator);
  await expect
    .element(page.getByText("Waiting for your friend to accept…"))
    .toBeVisible();

  services.answer(readChallenge, accepted);

  await expect.poll(() => app.path(), { timeout: 5000 }).toBe(gamePath);
});

test("an accepted Challenge opens its Game", async () => {
  services.answer(readChallenge, accepted);

  const app = await openPage(challengePath);

  await expect.poll(() => app.path()).toBe(gamePath);
});

test("accepting a friend's Challenge opens the Game", async () => {
  services.answer(readChallenge, problem(403, "not-your-challenge"));
  services.answer(acceptChallenge, accepted);
  const app = await openPage(challengePath);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect.poll(() => app.path()).toBe(gamePath);
});

test("accepting a friend's pending Challenge opens the Game", async () => {
  services.answer(readChallenge, friendsPending);
  services.answer(acceptChallenge, accepted);
  const app = await openPage(challengePath, creator);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect.poll(() => app.path()).toBe(gamePath);
});

test("a Player is told when a Challenge is taken", async () => {
  services.answer(readChallenge, problem(403, "not-your-challenge"));
  services.answer(acceptChallenge, problem(409, "challenge-already-accepted"));
  await openPage(challengePath);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect
    .element(
      page.getByText("Someone else has already accepted this Challenge."),
    )
    .toBeVisible();
});

test("a Player is told when there is no such Challenge", async () => {
  services.answer(readChallenge, problem(404, "challenge-not-found"));

  await openPage(challengePath);

  await expect
    .element(page.getByText("There is no such Challenge."))
    .toBeVisible();
});
