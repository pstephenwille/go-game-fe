import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  CHALLENGE_CREATED_AT,
  FakeServices,
  problem,
} from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const challengeId = crypto.randomUUID();
const gameId = crypto.randomUUID();
const challengePath = `/challenges/${challengeId}`;
const gamePath = `/games/${gameId}`;
const readChallenge = `GET ${challengePath}`;
const acceptChallenge = `POST ${challengePath}/acceptance`;
const creator = crypto.randomUUID();
const friend = crypto.randomUUID();
const pendingBody = {
  challengeId,
  status: "pending",
  boardSize: 9,
  createdAt: CHALLENGE_CREATED_AT,
};
const pending = {
  status: 200,
  body: { ...pendingBody, creatorPlayerId: creator },
};
const friendsPending = {
  status: 200,
  body: { ...pendingBody, boardSize: 13, creatorPlayerId: friend },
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
  await page.getByRole("button", { name: "Create Challenge" }).click();

  await expect
    .element(page.getByLabelText("Link for your friend"))
    .toHaveValue(location.origin + challengePath);
  await expect
    .element(page.getByText("Waiting for your friend to accept…"))
    .toBeVisible();
  await expect.element(page.getByText("A 9×9 Game")).toBeVisible();
  expect(app.path()).toBe(challengePath);
  expect(services.requests[0].authorization).toBe("Bearer identity-token");
});

test("a Challenge is 19×19 unless the Player chooses another size", async () => {
  services.answer("POST /challenges", { ...pending, status: 201 });
  services.answer(readChallenge, pending);
  await openPage("/challenges/new", creator);

  await expect
    .element(page.getByRole("radio", { name: "19×19" }))
    .toBeChecked();
  await page.getByRole("button", { name: "Create Challenge" }).click();

  await expect
    .element(page.getByLabelText("Link for your friend"))
    .toBeVisible();
  expect(services.received("POST /challenges")[0].body).toEqual({
    boardSize: 19,
  });
});

test("the Player who creates a Challenge chooses a 9×9, 13×13 or 19×19 Board", async () => {
  await openPage("/challenges/new", creator);

  await expect.element(page.getByRole("radio", { name: "9×9" })).toBeVisible();
  await expect
    .element(page.getByRole("radio", { name: "13×13" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("radio", { name: "19×19" }))
    .toBeVisible();
});

test("the Player who creates a Challenge can choose a smaller Board", async () => {
  services.answer("POST /challenges", { ...pending, status: 201 });
  services.answer(readChallenge, pending);
  await openPage("/challenges/new", creator);

  await page.getByText("13×13").click();
  await page.getByRole("button", { name: "Create Challenge" }).click();

  await expect
    .element(page.getByLabelText("Link for your friend"))
    .toBeVisible();
  expect(services.received("POST /challenges")[0].body).toEqual({
    boardSize: 13,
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

test("a friend sees the Board Size before accepting", async () => {
  services.answer(readChallenge, friendsPending);

  await openPage(challengePath, creator);

  await expect.element(page.getByText("A 13×13 Game")).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Accept" }))
    .toBeVisible();
});

test("a Player is told when another Player already accepted a Challenge", async () => {
  services.answer(readChallenge, problem(403, "not-your-challenge"));

  await openPage(challengePath);

  await expect
    .element(
      page.getByText("Someone else has already accepted this Challenge."),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Accept" }))
    .not.toBeInTheDocument();
});

test("accepting a friend's pending Challenge opens the Game", async () => {
  services.answer(readChallenge, friendsPending);
  services.answer(acceptChallenge, accepted);
  const app = await openPage(challengePath, creator);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect.poll(() => app.path()).toBe(gamePath);
});

test("a Player is told when a Challenge is taken", async () => {
  services.answer(readChallenge, friendsPending);
  services.answer(acceptChallenge, problem(409, "challenge-already-accepted"));
  await openPage(challengePath);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect
    .element(
      page.getByText("Someone else has already accepted this Challenge."),
    )
    .toBeVisible();
});

const NO_LONGER_ACTIVE = "This Challenge link is no longer active.";

test("a link to a Challenge that is gone, or never was, is no longer active", async () => {
  services.answer(readChallenge, problem(404, "challenge-not-found"));

  await openPage(challengePath);

  await expect.element(page.getByText(NO_LONGER_ACTIVE)).toBeVisible();
});

test("pressing Accept after the creator canceled says the link is no longer active", async () => {
  services.answer(readChallenge, friendsPending);
  services.answer(acceptChallenge, problem(404, "challenge-not-found"));
  await openPage(challengePath);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect.element(page.getByText(NO_LONGER_ACTIVE)).toBeVisible();
});
