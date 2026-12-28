import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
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
const ONE_MINUTE_MILLISECONDS = 60_000;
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
  const app = await openPage("/games", creator);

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

const failureMessage = () => page.getByText("That didn't work. Try again.");

test("only an Acceptance that fails says to try again", async () => {
  services.answer(readChallenge, friendsPending);
  services.answer(acceptChallenge, problem(401, "unauthenticated"));
  await openPage(challengePath);
  const acceptButton = page.getByRole("button", { name: "Accept" });
  await expect.element(acceptButton).toBeVisible();
  await expect.element(failureMessage()).not.toBeInTheDocument();

  await acceptButton.click();

  await expect.element(failureMessage()).toBeVisible();
  await expect.element(acceptButton).toBeEnabled();
});

test("clicking the box with the link selects the whole link, ready to copy", async () => {
  services.answer(readChallenge, pending);
  await openPage(challengePath, creator);
  const linkBox = page.getByLabelText("Link for your friend");

  await linkBox.click();

  const { selectionStart, selectionEnd, value } =
    linkBox.element() as HTMLInputElement;
  expect(value.slice(selectionStart ?? 0, selectionEnd ?? 0)).toBe(
    location.origin + challengePath,
  );
});

describe("The browser's Back button", () => {
  test("goes from a new Challenge's link to the page before the form, not to the form", async () => {
    services.answer("POST /challenges", { ...pending, status: 201 });
    services.answer(readChallenge, pending);
    const app = await openPage("/games", creator);
    await page.getByRole("button", { name: "Challenge a friend" }).click();
    await page.getByRole("button", { name: "Create Challenge" }).click();
    await expect.poll(() => app.path()).toBe(challengePath);

    app.goBack();

    await expect.poll(() => app.path()).toBe("/games");
  });

  test("goes from a Game to the page before the Challenge that was accepted, not to the Challenge", async () => {
    services.answer(readChallenge, friendsPending);
    services.answer(acceptChallenge, accepted);
    const app = await openPage("/games", creator);
    app.visit(challengePath);
    await page.getByRole("button", { name: "Accept" }).click();
    await expect.poll(() => app.path()).toBe(gamePath);

    app.goBack();

    await expect.poll(() => app.path()).toBe("/games");
  });
});

describe("While a Challenge is still being read", () => {
  test("its page says that it is loading", async () => {
    services.answer(readChallenge, pending);
    const letChallengeBeRead = services.hold(readChallenge);
    await openPage(challengePath, creator);
    await expect.poll(() => services.received(readChallenge)).toHaveLength(1);

    await expect.element(page.getByText("Loading…")).toBeVisible();
    letChallengeBeRead();

    await expect
      .element(page.getByLabelText("Link for your friend"))
      .toBeVisible();
  });

  test("its page doesn't show the link of the Challenge that the Player looked at before", async () => {
    const otherPath = `/challenges/${crypto.randomUUID()}`;
    const readOther = `GET ${otherPath}`;
    services.answer(readChallenge, pending);
    services.answer(readOther, pending);
    services.hold(readOther);
    const app = await openPage(challengePath, creator);
    await expect
      .element(page.getByLabelText("Link for your friend"))
      .toBeVisible();

    app.visit(otherPath);

    await expect.element(page.getByText("Loading…")).toBeVisible();
    await expect
      .element(page.getByLabelText("Link for your friend"))
      .not.toBeInTheDocument();
  });
});

test("a Challenge that can't be read says to reload the page", async () => {
  services.answer(readChallenge, problem(401, "unauthenticated"));

  await openPage(challengePath);

  await expect
    .element(page.getByText("The Challenge didn't load. Reload the page."))
    .toBeVisible();
});

const NO_LONGER_ACTIVE = "This Challenge link is no longer active.";

test("a link to a Challenge that is gone, or never was, is no longer active", async () => {
  services.answer(readChallenge, problem(404, "challenge-not-found"));

  await openPage(challengePath);

  await expect.element(page.getByText(NO_LONGER_ACTIVE)).toBeVisible();
});

test("the page of a Challenge that is gone doesn't keep asking for it", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  services.answer(readChallenge, problem(404, "challenge-not-found"));
  await openPage(challengePath);
  await expect.element(page.getByText(NO_LONGER_ACTIVE)).toBeVisible();

  vi.advanceTimersByTime(ONE_MINUTE_MILLISECONDS);
  await new Promise((resolve) => setTimeout(resolve, 100));

  expect(services.received(readChallenge)).toHaveLength(1);
});

test("after a Cancellation, pressing Accept says the link is no longer active", async () => {
  services.answer(readChallenge, friendsPending);
  services.answer(acceptChallenge, problem(404, "challenge-not-found"));
  await openPage(challengePath);

  await page.getByRole("button", { name: "Accept" }).click();

  await expect.element(page.getByText(NO_LONGER_ACTIVE)).toBeVisible();
});
