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

  await openPage("/", playerId);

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

  await openPage("/", playerId);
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
    moves: [],
  },
  lastPlayedAt: "2026-12-14T12:00:00.000Z",
});

const listedGames = () =>
  page.getByRole("list", { name: "Games" }).getByRole("listitem");

test("a Player without Pending Challenges is told so, and their Games still show", async () => {
  services.answer("GET /games", {
    status: 200,
    body: { games: [gameAgainstAda()] },
  });

  await openPage("/", playerId);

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

  await openPage("/", playerId);

  await expect
    .element(
      page.getByText("Your Pending Challenges didn't load. Reload the page."),
    )
    .toBeVisible();
  await expect.element(listedGames().first()).toBeVisible();
});
