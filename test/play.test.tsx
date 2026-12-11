import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { type Locator, page, userEvent } from "vitest/browser";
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
    name: new RegExp(
      `^Column ${column}, row ${row}, ${contents}(, last placed)?$`,
    ),
  });
}

const allPoints = () => page.getByRole("button", { name: /^Column/ });
const allStones = () => page.getByRole("button", { name: /stone/ });
const lastPlaced = () => page.getByRole("button", { name: /last placed$/ });

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

const TAP_AGAIN = "Tap the same Point again to place your Stone.";
const PREVIEW_OPACITY = "0.55";

function previewAt(column: number, row: number) {
  return point(column, row, "empty").getByTestId("preview");
}

/** The test browser has no touchscreen, so this sends what one would. */
function touch(locator: Locator): void {
  const element = locator.element();
  const press = { bubbles: true, pointerType: "touch" };
  element.dispatchEvent(new PointerEvent("pointerdown", press));
  element.dispatchEvent(new PointerEvent("click", press));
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

test("only the last Stone placed is marked", async () => {
  setGame(first);
  await openAsBlack();
  await expect
    .element(lastPlaced())
    .toHaveAccessibleName("Column 5, row 5, black stone, last placed");

  announce(second);

  await expect
    .element(lastPlaced())
    .toHaveAccessibleName("Column 6, row 5, white stone, last placed");
  expect(page.getByTestId("last-placed-mark").elements()).toHaveLength(1);
});

test("nothing is marked in a new Game", async () => {
  setGame();
  await openAsBlack();
  await expectText(YOUR_TURN);

  expect(lastPlaced().elements()).toHaveLength(0);
});

test("the tab title says when it is the Player's turn", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);
  expect(document.title).not.toContain("Your turn");

  announce(first);

  await expect.poll(() => document.title).toBe("Your turn – Go");
});

test("the tab title stops saying so once the turn passes", async () => {
  setGame();
  services.answer(placeStone, { status: 201, body: first });
  await openAsBlack();
  await expect.poll(() => document.title).toBe("Your turn – Go");

  await point(5, 5, "empty").click();

  await expect.poll(() => document.title).not.toContain("Your turn");
});

test("the tab title stops saying so after leaving the Game", async () => {
  setGame();
  await openAsBlack();
  await expect.poll(() => document.title).toBe("Your turn – Go");

  await page.getByRole("link", { name: "Go" }).click();

  await expect.poll(() => document.title).not.toContain("Your turn");
});

test("touching an empty Point previews a Stone without placing it", async () => {
  setGame();
  await openAsBlack();
  await expectText(YOUR_TURN);

  touch(point(2, 2, "empty"));

  await expectText(TAP_AGAIN);
  await expect
    .element(previewAt(2, 2))
    .toHaveStyle({ opacity: PREVIEW_OPACITY });
  expect(services.received(placeStone)).toEqual([]);
});

test("touching the same Point again places the Stone", async () => {
  setGame();
  services.answer(placeStone, { status: 201, body: first });
  await openAsBlack();
  await expectText(YOUR_TURN);

  touch(point(5, 5, "empty"));
  await expectText(TAP_AGAIN);
  touch(point(5, 5, "empty"));

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expect.element(page.getByText(TAP_AGAIN)).not.toBeInTheDocument();
});

test("touching another Point moves the preview there", async () => {
  setGame();
  await openAsBlack();
  await expectText(YOUR_TURN);

  touch(point(2, 2, "empty"));
  await expectText(TAP_AGAIN);
  touch(point(3, 8, "empty"));

  await expect
    .element(previewAt(3, 8))
    .toHaveStyle({ opacity: PREVIEW_OPACITY });
  await expect.element(previewAt(2, 2)).toHaveStyle({ opacity: "0" });
  expect(services.received(placeStone)).toEqual([]);
});

test("touching a Point on the opponent's turn previews nothing", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);

  touch(point(2, 2, "empty"));

  await expect.element(page.getByText(TAP_AGAIN)).not.toBeInTheDocument();
  expect(previewAt(2, 2).elements()).toHaveLength(0);
});

test("touching an occupied Point says why a Stone can't go there", async () => {
  setGame(first);
  await openAsWhite();
  await expectText(YOUR_TURN);

  touch(point(5, 5, "black stone"));

  await expectText("There is already a Stone on that Point.");
});

test("an empty Point under the mouse previews a Stone", async () => {
  setGame();
  await openAsBlack();
  await expectText(YOUR_TURN);

  await point(4, 4, "empty").hover();

  await expect
    .element(previewAt(4, 4))
    .toHaveStyle({ opacity: PREVIEW_OPACITY });
});

test("nothing is previewed under the mouse on the opponent's turn", async () => {
  setGame();
  await openAsWhite();
  await expectText(OPPONENTS_TURN);

  await point(4, 4, "empty").hover();

  expect(previewAt(4, 4).elements()).toHaveLength(0);
});

const cornerCapture = [
  placement(1, 2, 1),
  placement(2, 1, 1),
  placement(3, 1, 2),
];

test("a Player's Capture removes the opponent's Stone", async () => {
  setGame(...cornerCapture.slice(0, 2));
  services.answer(placeStone, { status: 201, body: cornerCapture[2] });
  await openAsBlack();
  await expect.element(point(1, 1, "white stone")).toBeVisible();

  await point(1, 2, "empty").click();

  await expect.element(point(1, 1, "empty")).toBeVisible();
  await expect.element(point(1, 2, "black stone")).toBeVisible();
});

test("an opponent's Capture removes the Player's Stone", async () => {
  setGame(...cornerCapture.slice(0, 2));
  await openAsWhite();
  await expect.element(point(1, 1, "white stone")).toBeVisible();

  announce(cornerCapture[2]);

  await expect.element(point(1, 1, "empty")).toBeVisible();
});

test("a Game opened after a Capture shows it", async () => {
  setGame(...cornerCapture);

  await openAsWhite();

  await expect.element(point(2, 1, "black stone")).toBeVisible();
  await expect.element(point(1, 1, "empty")).toBeVisible();
});

test("a Stone can be placed where one was captured", async () => {
  const played = [...cornerCapture, placement(4, 9, 9)];
  setGame(...played);
  services.answer(placeStone, { status: 201, body: placement(5, 1, 1) });
  await openAsBlack();

  await point(1, 1, "empty").click();

  await expect.element(point(1, 1, "black stone")).toBeVisible();
});

test("Self-Capture is refused, with the reason", async () => {
  setGame(placement(1, 2, 1), placement(2, 9, 9), placement(3, 1, 2));
  await openAsWhite();

  await point(1, 1, "empty").click();

  await expectText("That Placement would leave your Stones with no Liberties.");
  await expectText(YOUR_TURN);
  expect(services.received(placeStone)).toEqual([]);
});

test("a Placement that breaks Situational Superko is refused, with the reason", async () => {
  setGame(
    placement(1, 1, 2),
    placement(2, 3, 1),
    placement(3, 2, 1),
    placement(4, 2, 2),
    placement(5, 9, 9),
    placement(6, 1, 1),
  );
  await openAsBlack();

  await point(2, 1, "empty").click();

  await expectText("That Placement would repeat an earlier Board.");
  await expectText(YOUR_TURN);
  expect(services.received(placeStone)).toEqual([]);
});
