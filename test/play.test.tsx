import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const gameId = crypto.randomUUID();
const blackPlayerId = crypto.randomUUID();
const whitePlayerId = crypto.randomUUID();
const gamePath = `/games/${gameId}`;
const readGame = `GET ${gamePath}`;
const placeStone = `POST ${gamePath}/placements`;

const YOUR_TURN = "It's your turn.";
const OPPONENTS_TURN = "It's your opponent's turn.";
const RECONNECTING = "Reconnecting…";

interface Placement {
  type: "placement";
  moveNumber: number;
  color: "black" | "white";
  point: { column: number; row: number };
}

function placement(moveNumber: number, column: number, row: number): Placement {
  const color = moveNumber % 2 === 1 ? "black" : "white";
  return { type: "placement", moveNumber, color, point: { column, row } };
}

const first = placement(1, 5, 5);
const second = placement(2, 6, 5);

let services: FakeServices;

function setGame(...moves: Placement[]): void {
  services.answer(readGame, {
    status: 200,
    body: { gameId, blackPlayerId, whitePlayerId, boardSize: 9, moves },
  });
}

function announce(placed: Placement): void {
  services.announce({ type: "StonePlaced", gameId, placement: placed });
}

function openAsBlack() {
  return openPage(gamePath, blackPlayerId);
}

function openAsWhite() {
  return openPage(gamePath, whitePlayerId);
}

function point(column: number, row: number, contents: string) {
  return page.getByRole("button", {
    name: `Column ${column}, row ${row}, ${contents}`,
  });
}

const allPoints = () => page.getByRole("button", { name: /^Column/ });
const allStones = () => page.getByRole("button", { name: /stone$/ });

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

beforeEach(() => {
  services = new FakeServices();
});

afterEach(() => {
  vi.useRealTimers();
});

test("a new Game shows an empty Board to Black, who plays first", async () => {
  setGame();

  await openAsBlack();

  await expectText("You play Black.");
  await expectText(YOUR_TURN);
  await expect.element(point(1, 1, "empty")).toBeVisible();
  expect(allPoints().elements()).toHaveLength(81);
  expect(allStones().elements()).toHaveLength(0);
  expect(page.getByTestId("star-point").elements()).toHaveLength(5);
});

test("a Game in progress shows its Stones", async () => {
  setGame(first, second);

  await openAsWhite();

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expect.element(point(6, 5, "white stone")).toBeVisible();
  await expectText("You play White.");
  await expectText(OPPONENTS_TURN);
});

test("a Game that has only just started appears once it exists", async () => {
  services.acceptsConnections = false;
  services.answer(readGame, problem(404, "game-not-found"));
  await openAsBlack();
  await expect
    .poll(() => services.received(readGame).length)
    .toBeGreaterThan(0);

  services.acceptsConnections = true;
  setGame();

  await expectText(YOUR_TURN);
});

test("a Player is told when there is no such Game", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  services.acceptsConnections = false;
  services.answer(readGame, problem(404, "game-not-found"));
  await openAsBlack();

  vi.setSystemTime(Date.now() + 31_000);

  await expectText("There is no such Game.");
  expect(allPoints().elements()).toHaveLength(0);
});

test("anyone else is told that it is not their Game", async () => {
  services.acceptsConnections = false;
  services.answer(readGame, problem(403, "not-your-game"));

  await openAsBlack();

  await expectText("You don't play in this Game.");
  expect(allPoints().elements()).toHaveLength(0);
});

test("choosing an empty Point places a Stone", async () => {
  setGame();
  services.answer(placeStone, { status: 201, body: first });
  await openAsBlack();

  await point(5, 5, "empty").click();

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expectText(OPPONENTS_TURN);
  expect(services.received(placeStone)).toMatchObject([
    { body: { moveNumber: 1, point: { column: 5, row: 5 } } },
  ]);
});

test("a Stone can be placed with the keyboard alone", async () => {
  setGame();
  services.answer(placeStone, {
    status: 201,
    body: placement(1, 2, 1),
  });
  await openAsBlack();
  point(1, 1, "empty").element().focus();

  await userEvent.keyboard("{Tab}{Enter}");

  await expect.element(point(2, 1, "black stone")).toBeVisible();
});

test("an occupied Point is refused without asking Gameplay", async () => {
  setGame(first);
  await openAsWhite();

  await point(5, 5, "black stone").click();

  await expectText("There is already a Stone on that Point.");
  expect(services.received(placeStone)).toEqual([]);
});

test("nothing is sent on the opponent's turn", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);

  await point(5, 5, "empty").click();

  expect(services.received(placeStone)).toEqual([]);
});

test("a rejected Placement shows the Game as Gameplay has it", async () => {
  setGame();
  services.answer(placeStone, problem(409, "stale-move-number"));
  await openAsBlack();
  await expectText(YOUR_TURN);
  setGame(first);

  await point(1, 1, "empty").click();

  await expectText("Your Stone was not accepted.");
  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expect.element(point(1, 1, "empty")).toBeVisible();
});

test("the opponent's Stone appears when it is announced", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);

  announce(first);

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expectText(YOUR_TURN);
  const { searchParams } = services.connections[0].url;
  expect(searchParams.get("gameId")).toBe(gameId);
  expect(searchParams.get("token")).toBe("identity-token");
});

test("a Stone announced twice appears once", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);

  announce(first);
  announce(first);

  await expectText(YOUR_TURN);
  expect(allStones().elements()).toHaveLength(1);
});

test("a missed Stone is read from the Game Record", async () => {
  setGame();
  await openAsBlack();
  await expectText(YOUR_TURN);
  setGame(first, second);

  announce(second);

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expect.element(point(6, 5, "white stone")).toBeVisible();
});

test("a Stone placed while disconnected appears after reconnecting", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);

  services.acceptsConnections = false;
  services.dropConnections();
  await expectText(RECONNECTING);
  setGame(first);
  services.acceptsConnections = true;

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expect.element(page.getByText(RECONNECTING)).not.toBeInTheDocument();
});

test("leaving a Game closes its connection", async () => {
  setGame();
  await openAsBlack();
  await expectText(YOUR_TURN);
  const onClose = vi.fn();
  services.connections[0].addEventListener("close", onClose);

  await page.getByRole("link", { name: "Go" }).click();

  await expect.poll(() => onClose.mock.calls.length).toBeGreaterThan(0);
});
