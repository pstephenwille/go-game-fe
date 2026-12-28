import "../src/styles.css";
import { beforeEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { useComputerScreen } from "./support/screens.ts";

const playerId = crypto.randomUUID();
const olderId = crypto.randomUUID();
const newerId = crypto.randomUUID();

let services: FakeServices;

const pendingChallenges = () =>
  page.getByRole("list", { name: "Pending Challenges" }).getByRole("listitem");

function pending(challengeId: string, boardSize: number, createdAt: string) {
  return {
    challengeId,
    status: "pending",
    boardSize,
    creatorPlayerId: playerId,
    createdAt,
  };
}

function setPendingChallenges(...challenges: object[]): void {
  services.answer("GET /challenges", { status: 200, body: { challenges } });
}

beforeEach(async () => {
  services = new FakeServices();
  services.answer(`GET /players/${playerId}`, {
    status: 200,
    body: { playerId, playerName: "Grace.Hopper" },
  });
  await useComputerScreen();
});

test("Pending Challenges show their Board Size, created time and link, newest first", async () => {
  setPendingChallenges(
    pending(newerId, 13, "2026-12-14T15:30:00.000Z"),
    pending(olderId, 19, "2026-12-14T09:00:00.000Z"),
  );

  await openPage("/games", playerId);

  const [newer, older] = [
    pendingChallenges().nth(0),
    pendingChallenges().nth(1),
  ];
  await expect.element(newer.getByText("13×13")).toBeVisible();
  await expect
    .element(newer.getByText("Created Dec 14, 2026, 3:30 PM"))
    .toBeVisible();
  await expect
    .element(newer.getByRole("textbox", { name: "Link for your friend" }))
    .toHaveValue(`${location.origin}/challenges/${newerId}`);
  await expect.element(older.getByText("19×19")).toBeVisible();
  await expect
    .element(older.getByText("Created Dec 14, 2026, 9:00 AM"))
    .toBeVisible();
  await expect
    .element(older.getByRole("textbox", { name: "Link for your friend" }))
    .toHaveValue(`${location.origin}/challenges/${olderId}`);
});

test("Copy puts that Pending Challenge's link on the clipboard", async () => {
  const writeText = vi
    .spyOn(navigator.clipboard, "writeText")
    .mockResolvedValue();
  setPendingChallenges(
    pending(newerId, 13, "2026-12-14T15:30:00.000Z"),
    pending(olderId, 19, "2026-12-14T09:00:00.000Z"),
  );

  await openPage("/games", playerId);
  await pendingChallenges()
    .nth(1)
    .getByRole("button", { name: "Copy" })
    .click();

  expect(writeText).toHaveBeenCalledWith(
    `${location.origin}/challenges/${olderId}`,
  );
});

const gameAgainstAda = () => ({
  game: {
    gameId: crypto.randomUUID(),
    blackPlayerId: playerId,
    whitePlayerId: crypto.randomUUID(),
    boardSize: 9,
    startedAt: "2026-12-14T12:00:00.000Z",
    moves: [],
  },
  lastPlayedAt: "2026-12-14T12:00:00.000Z",
});

const listedGames = () =>
  page.getByRole("list", { name: "Games in progress" }).getByRole("listitem");

test("a Player without Pending Challenges is told so, and their Games still show", async () => {
  services.answer("GET /games", {
    status: 200,
    body: { games: [gameAgainstAda()] },
  });

  await openPage("/games", playerId);

  await expect
    .element(page.getByText("You have no pending Challenges."))
    .toBeVisible();
  await expect.element(listedGames().first()).toBeVisible();
});

test("a Player whose Pending Challenges don't load is told to reload, and their Games still show", async () => {
  services.answer("GET /challenges", problem(401, "unauthenticated"));
  services.answer("GET /games", {
    status: 200,
    body: { games: [gameAgainstAda()] },
  });

  await openPage("/games", playerId);

  await expect
    .element(
      page.getByText("Your Pending Challenges didn't load. Reload the page."),
    )
    .toBeVisible();
  await expect.element(listedGames().first()).toBeVisible();
});

test("Cancel Challenge cancels that Pending Challenge, which leaves the list at once", async () => {
  setPendingChallenges(
    pending(newerId, 13, "2026-12-14T15:30:00.000Z"),
    pending(olderId, 19, "2026-12-14T09:00:00.000Z"),
  );
  services.answer(`DELETE /challenges/${olderId}`, { status: 204, body: {} });

  await openPage("/games", playerId);
  await pendingChallenges()
    .nth(1)
    .getByRole("button", { name: "Cancel Challenge" })
    .click();

  await expect.element(pendingChallenges().nth(1)).not.toBeInTheDocument();
  await expect
    .element(
      pendingChallenges()
        .first()
        .getByRole("textbox", { name: "Link for your friend" }),
    )
    .toHaveValue(`${location.origin}/challenges/${newerId}`);
  expect(services.received(`DELETE /challenges/${olderId}`)).toHaveLength(1);
});

test("canceling the only Pending Challenge leaves none", async () => {
  setPendingChallenges(pending(olderId, 19, "2026-12-14T09:00:00.000Z"));
  services.answer(`DELETE /challenges/${olderId}`, { status: 204, body: {} });

  await openPage("/games", playerId);
  await page.getByRole("button", { name: "Cancel Challenge" }).click();

  await expect
    .element(page.getByText("You have no pending Challenges."))
    .toBeVisible();
});

test("only a cancel that fails says to try again, and it keeps the Pending Challenge", async () => {
  setPendingChallenges(pending(olderId, 19, "2026-12-14T09:00:00.000Z"));
  services.answer(
    `DELETE /challenges/${olderId}`,
    problem(401, "unauthenticated"),
  );

  await openPage("/games", playerId);
  const failureMessage = page.getByText("That didn't work. Try again.");
  await expect.element(pendingChallenges().first()).toBeVisible();
  await expect.element(failureMessage).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Cancel Challenge" }).click();

  await expect.element(failureMessage).toBeVisible();
  await expect.element(pendingChallenges().first()).toBeVisible();
});

test("while the Pending Challenges are still loading, the page says so, and not that they didn't load", async () => {
  const letThemLoad = services.hold("GET /challenges");
  await openPage("/games", playerId);

  await expect.element(page.getByText("Loading…")).toBeVisible();
  await expect.element(page.getByText(/didn't load/)).not.toBeInTheDocument();
  letThemLoad();

  await expect.element(page.getByText("Loading…")).not.toBeInTheDocument();
});
