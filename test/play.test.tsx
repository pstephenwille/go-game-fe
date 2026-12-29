import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  directionsOfLines,
  point,
  shadeAt,
  shadeOfMarkAt,
  touch,
} from "./support/board.ts";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { usePhoneScreen } from "./support/screens.ts";

const gameId = crypto.randomUUID();

const blackPlayerId = crypto.randomUUID();

const whitePlayerId = crypto.randomUUID();

const gamePath = `/games/${gameId}`;

const readGame = `GET ${gamePath}`;

const passes = `POST ${gamePath}/passes`;

const resignations = `POST ${gamePath}/resignations`;

const placeStone = `POST ${gamePath}/placements`;

const proposals = `POST ${gamePath}/dead-stone-proposals`;

const acceptances = `POST ${gamePath}/acceptances`;

const disputes = `POST ${gamePath}/disputes`;

const GAME_STARTED_AT = "2026-12-22T09:00:00.000Z";

const MOVE_MADE_AT = "2026-12-22T09:00:30.000Z";

const YOUR_TURN = "It's your turn.";

const OPPONENTS_TURN = "It's your friend's turn.";

const RECONNECTING = "Reconnecting…";

interface Placement {
  type: "placement";
  moveNumber: number;
  color: "black" | "white";
  madeAt: string;
  point: { column: number; row: number };
}

function colorOfMove(moveNumber: number): "black" | "white" {
  return moveNumber % 2 === 1 ? "black" : "white";
}

function placement(moveNumber: number, column: number, row: number): Placement {
  const color = colorOfMove(moveNumber);
  return {
    type: "placement",
    moveNumber,
    color,
    point: { column, row },
    madeAt: MOVE_MADE_AT,
  };
}

interface StonelessMove {
  type: "pass" | "resignation" | "acceptance" | "dispute";
  moveNumber: number;
  color: "black" | "white";
  madeAt: string;
}

interface AcceptanceMarkingStones {
  type: "acceptance";
  moveNumber: number;
  color: "white";
  madeAt: string;
  candidates: { column: number; row: number }[];
}

function pass(moveNumber: number): StonelessMove {
  return {
    type: "pass",
    moveNumber,
    color: colorOfMove(moveNumber),
    madeAt: MOVE_MADE_AT,
  };
}

function resignation(moveNumber: number): StonelessMove {
  return {
    type: "resignation",
    moveNumber,
    color: colorOfMove(moveNumber),
    madeAt: MOVE_MADE_AT,
  };
}

interface Proposal {
  type: "dead-stone-proposal";
  moveNumber: number;
  color: "black";
  madeAt: string;
  candidates: { column: number; row: number }[];
}

function proposal(
  moveNumber: number,
  ...candidates: [number, number][]
): Proposal {
  return {
    type: "dead-stone-proposal",
    moveNumber,
    color: "black",
    candidates: candidates.map(([column, row]) => ({ column, row })),
    madeAt: MOVE_MADE_AT,
  };
}

function acceptance(
  moveNumber: number,
  color: "black" | "white" = "white",
): StonelessMove {
  return { type: "acceptance", moveNumber, color, madeAt: MOVE_MADE_AT };
}

/** White's Acceptance of Black's proposal, marking Black Stones dead too. */
function acceptanceMarking(
  moveNumber: number,
  ...candidates: [number, number][]
): AcceptanceMarkingStones {
  return {
    type: "acceptance",
    moveNumber,
    color: "white",
    candidates: candidates.map(([column, row]) => ({ column, row })),
    madeAt: MOVE_MADE_AT,
  };
}

function dispute(
  moveNumber: number,
  color: "black" | "white" = "white",
): StonelessMove {
  return { type: "dispute", moveNumber, color, madeAt: MOVE_MADE_AT };
}

type AnyMove = Placement | StonelessMove | Proposal | AcceptanceMarkingStones;

const first = placement(1, 5, 5);

const second = placement(2, 6, 5);

/** Black surrounds one corner Point and White the opposite one, then both pass. */
const passedGame = [
  placement(1, 1, 2),
  placement(2, 9, 8),
  placement(3, 2, 1),
  placement(4, 8, 9),
  pass(5),
  pass(6),
];

/** Every Stone counts, since Black proposes none as dead. */
const endedGame = [...passedGame, proposal(7), acceptance(8)];

/** Black surrounds one corner Point, and White has a group of two in the opposite one. */
const proposalDue = [
  placement(1, 1, 2),
  placement(2, 9, 8),
  placement(3, 2, 1),
  placement(4, 9, 9),
  pass(5),
  pass(6),
];

const whiteGroupProposed = [...proposalDue, proposal(7, [9, 8])];

let services: FakeServices;

function setGameOfSize(boardSize: number, ...moves: AnyMove[]): void {
  services.answer(readGame, {
    status: 200,
    body: {
      gameId,
      blackPlayerId,
      whitePlayerId,
      boardSize,
      startedAt: GAME_STARTED_AT,
      moves,
    },
  });
}

function setGame(...moves: AnyMove[]): void {
  setGameOfSize(9, ...moves);
}

function starPointNames(): (string | null | undefined)[] {
  return page
    .getByTestId("star-point")
    .elements()
    .map((starPoint) =>
      starPoint.closest("button")?.getAttribute("aria-label"),
    );
}

function setPlayer(playerId: string, playerName?: string): void {
  services.answer(`GET /players/${playerId}`, {
    status: 200,
    body: { playerId, playerName },
  });
}

function announce(placed: Placement): void {
  services.announce({ type: "StonePlaced", gameId, placement: placed });
}

function announcePass(passed: StonelessMove): void {
  services.announce({ type: "PlayerPassed", gameId, pass: passed });
}

function openAsBlack() {
  return openPage(gamePath, blackPlayerId);
}

function openAsWhite() {
  return openPage(gamePath, whitePlayerId);
}

const passButton = () => page.getByRole("button", { name: "Pass" });

const resignButton = () => page.getByRole("button", { name: "Resign" });

const confirmation = () => page.getByRole("alertdialog");

const allPoints = () => page.getByRole("button", { name: /^Column/ });

const allStones = () => page.getByRole("button", { name: /stone/ });

const lastPlaced = () => page.getByRole("button", { name: /last placed$/ });

async function expectText(text: string | RegExp): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

const TAP_AGAIN = "Tap the same Point again to place your Stone.";

const PREVIEW_OPACITY = "0.55";

function previewAt(column: number, row: number) {
  return point(column, row, "empty").getByTestId("preview");
}

beforeEach(() => {
  services = new FakeServices();
  setPlayer(blackPlayerId);
  setPlayer(whitePlayerId);
  services.answer(`GET ${gamePath}/rematch`, { status: 200, body: {} });
});

afterEach(() => {
  vi.useRealTimers();
});

/** Longer than the first two waits before reconnecting, 500 and 1000 milliseconds. */
const LONGER_THAN_TWO_RETRIES_MILLISECONDS = 1_700;

/** Longer than any request that would follow at once takes to be sent. */
const MOMENT_MILLISECONDS = 150;

function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** White has three Strings: two in the last column, and two in the last row. */
const threeWhiteStrings = [
  placement(1, 1, 2),
  placement(2, 9, 9),
  placement(3, 2, 1),
  placement(4, 9, 5),
  placement(5, 1, 3),
  placement(6, 5, 9),
  pass(7),
  pass(8),
];

const cornerCapture = [
  placement(1, 2, 1),
  placement(2, 1, 1),
  placement(3, 1, 2),
];

const proposeButton = () =>
  page.getByRole("button", { name: "Propose Dead Stones" });

const acceptButton = () => page.getByRole("button", { name: "Accept" });

const disputeButton = () => page.getByRole("button", { name: "Dispute" });

const markedDead = () => page.getByRole("button", { name: /marked dead/ });

function markedPoint(column: number, row: number) {
  return page.getByRole("button", {
    name: new RegExp(
      `^Column ${column}, row ${row}, white stone(, last placed)?, marked dead$`,
    ),
  });
}

function markedStone(column: number, row: number, color: "black" | "white") {
  return page.getByRole("button", {
    name: new RegExp(
      `^Column ${column}, row ${row}, ${color} stone(, last placed)?, marked dead$`,
    ),
  });
}

/** Black captures White's corner Stone, then White captures Black's. */
const bothCapture = [
  placement(1, 2, 1),
  placement(2, 1, 1),
  placement(3, 1, 2),
  placement(4, 9, 8),
  placement(5, 9, 9),
  placement(6, 8, 9),
];

describe("In a real Game", () => {
  test.each([
    [
      9,
      [
        [3, 3],
        [7, 3],
        [5, 5],
        [3, 7],
        [7, 7],
      ],
    ],
    [
      13,
      [
        [4, 4],
        [10, 4],
        [7, 7],
        [4, 10],
        [10, 10],
      ],
    ],
    [
      19,
      [
        [4, 4],
        [10, 4],
        [16, 4],
        [4, 10],
        [10, 10],
        [16, 10],
        [4, 16],
        [10, 16],
        [16, 16],
      ],
    ],
  ])("Board Size %i shows its Star Points", async (boardSize, starPoints) => {
    setGameOfSize(boardSize);

    await openAsBlack();

    await expect.element(point(boardSize, boardSize, "empty")).toBeVisible();
    expect(allPoints().elements()).toHaveLength(boardSize ** 2);
    expect(starPointNames()).toEqual(
      starPoints.map(([column, row]) => `Column ${column}, row ${row}, empty`),
    );
  });

  test("a new Game shows an empty Board to Black, who plays first", async () => {
    setGame();

    await openAsBlack();

    await expectText("You play Black against your friend.");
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
    await expectText("You play White against your friend.");
    await expectText(OPPONENTS_TURN);
  });

  test("Stones are drawn in their Colors, and an empty Point shows the Board", async () => {
    setGame(first, second);

    await openAsBlack();

    await expect.element(point(6, 5, "white stone")).toBeVisible();
    expect(await shadeAt(point(5, 5, "black stone"))).toBe("black");
    expect(await shadeAt(point(6, 5, "white stone"))).toBe("white");
    expect(await shadeAt(point(4, 5, "empty"))).toBe("wood");
  });

  test("the lines of the Board stop at its edges, and join every Point inside it to its neighbors", async () => {
    setGame();
    await openAsBlack();
    await expectText(YOUR_TURN);

    expect(directionsOfLines(point(1, 1, "empty"))).toEqual({
      left: false,
      up: false,
      right: true,
      down: true,
    });
    expect(directionsOfLines(point(9, 9, "empty"))).toEqual({
      left: true,
      up: true,
      right: false,
      down: false,
    });
    expect(directionsOfLines(point(4, 6, "empty"))).toEqual({
      left: true,
      up: true,
      right: true,
      down: true,
    });
  });

  test("the Board is a square, with its columns side by side", async () => {
    setGame();
    await openAsBlack();
    await expectText(YOUR_TURN);

    const positionOf = (column: number, row: number) =>
      point(column, row, "empty").element().getBoundingClientRect();
    const topLeft = positionOf(1, 1);
    const topRight = positionOf(9, 1);
    const bottomLeft = positionOf(1, 9);

    expect(topRight.top).toBeCloseTo(topLeft.top, 0);
    expect(bottomLeft.left).toBeCloseTo(topLeft.left, 0);
    expect(topRight.left - topLeft.left).toBeCloseTo(
      bottomLeft.top - topLeft.top,
      0,
    );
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
    services.answer(`${readGame}/start`, problem(404, "game-not-found"));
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

  test("double-clicking a Point sends one Placement", async () => {
    setGame();
    services.answer(placeStone, { status: 201, body: first });
    const reply = services.hold(placeStone);
    await openAsBlack();

    await point(5, 5, "empty").dblClick();
    reply();

    await expect.element(point(5, 5, "black stone")).toBeVisible();
    expect(services.received(placeStone)).toHaveLength(1);
  });

  test("two clicks on a Point, faster than the page can redraw, send one Placement", async () => {
    setGame();
    services.answer(placeStone, { status: 201, body: first });
    await openAsBlack();
    await expectText(YOUR_TURN);
    const chosenPoint = point(5, 5, "empty").element() as HTMLElement;

    chosenPoint.click();
    chosenPoint.click();

    await expect.element(point(5, 5, "black stone")).toBeVisible();
    expect(services.received(placeStone)).toHaveLength(1);
  });

  test("a Player can place another Stone once their Opponent has answered the first, without reloading", async () => {
    setGame();
    services.answer(placeStone, { status: 201, body: first });
    await openAsBlack();
    await point(5, 5, "empty").click();
    await expectText(OPPONENTS_TURN);
    announce(second);
    await expectText(YOUR_TURN);
    services.answer(placeStone, { status: 201, body: placement(3, 7, 5) });

    await point(7, 5, "empty").click();

    await expect.element(point(7, 5, "black stone")).toBeVisible();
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

  test("a Stone cannot be placed on an occupied Point, and the Player is told why", async () => {
    setGame(first);
    await openAsWhite();

    await point(5, 5, "black stone").click();

    await expectText("There is already a Stone on that Point.");
    expect(services.received(placeStone)).toEqual([]);
  });

  test("nothing is sent on the Opponent's turn", async () => {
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

  test("the Opponent's Stone appears when it is announced", async () => {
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

  test("an announced Stone appears without reading the whole Game again", async () => {
    setGame();
    await openAsWhite();
    await expectText(OPPONENTS_TURN);

    announce(first);

    await expect.element(point(5, 5, "black stone")).toBeVisible();
    await waitFor(MOMENT_MILLISECONDS);
    expect(services.received(readGame)).toHaveLength(1);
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

  describe("When a Player's device goes offline, and the browser doesn't close the connection to the Game", () => {
    const goOffline = () => window.dispatchEvent(new Event("offline"));
    const comeBackOnline = () => window.dispatchEvent(new Event("online"));

    afterEach(comeBackOnline);

    test("the page says it is reconnecting, and shows the Opponent's Stone once the device is back online", async () => {
      setGame();
      await openAsWhite();
      await expectText(OPPONENTS_TURN);

      services.acceptsConnections = false;
      goOffline();
      await expectText(RECONNECTING);
      setGame(first);
      services.acceptsConnections = true;
      comeBackOnline();

      await expect.element(point(5, 5, "black stone")).toBeVisible();
      await expect
        .element(page.getByText(RECONNECTING))
        .not.toBeInTheDocument();
    });

    test("a Player on a phone sees that the page is reconnecting without scrolling", async () => {
      await usePhoneScreen();
      setGame();
      await openAsWhite();
      await expectText(OPPONENTS_TURN);

      services.acceptsConnections = false;
      goOffline();

      await expect.element(page.getByText(RECONNECTING)).toBeInViewport();
    });
  });

  test("a Stone placed while the page opens appears", async () => {
    setGame();
    const reply = services.hold(readGame);
    await openAsWhite();
    await expect.poll(() => services.received(readGame)).toHaveLength(1);

    announce(first);
    reply();

    await expect.element(point(5, 5, "black stone")).toBeVisible();
  });

  test("every Stone placed while the page opens appears", async () => {
    setGame();
    const reply = services.hold(readGame);
    await openAsWhite();
    await expect.poll(() => services.received(readGame)).toHaveLength(1);

    announce(first);
    announce(second);
    reply();

    await expect.element(point(6, 5, "white stone")).toBeVisible();
    await expect.element(point(5, 5, "black stone")).toBeVisible();
  });

  describe("When a Game can't be read, such as during an outage", () => {
    test("it appears once it can be read again", async () => {
      services.breakRequest(readGame);
      await openAsBlack();
      await expect
        .poll(() => services.received(readGame).length)
        .toBeGreaterThan(0);

      setGame();

      await expect
        .element(page.getByText(YOUR_TURN), { timeout: 3_000 })
        .toBeVisible();
    });

    test("the page keeps trying after 30 seconds, and doesn't say that there is no such Game", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      services.breakRequest(readGame);
      await openAsBlack();
      await expect
        .poll(() => services.received(readGame).length)
        .toBeGreaterThan(0);

      vi.setSystemTime(Date.now() + 31_000);
      const readsSoFar = services.received(readGame).length;
      await expect
        .poll(() => services.received(readGame).length, { timeout: 3_000 })
        .toBeGreaterThan(readsSoFar);
      await waitFor(MOMENT_MILLISECONDS);

      await expect
        .element(page.getByText("There is no such Game."))
        .not.toBeInTheDocument();
      setGame();
      await expect
        .element(page.getByText(YOUR_TURN), { timeout: 3_000 })
        .toBeVisible();
    }, 10_000);
  });

  test("the page waits longer before each new try to connect", async () => {
    setGame();
    services.acceptsConnections = false;
    await openAsBlack();
    await expect.poll(() => services.connections.length).toBeGreaterThan(0);

    await waitFor(LONGER_THAN_TWO_RETRIES_MILLISECONDS);

    expect(services.connections.length).toBeGreaterThan(1);
    expect(services.connections.length).toBeLessThanOrEqual(3);
  });

  test("an outdated Game Record removes no Stones", async () => {
    setGame(first);
    await openAsWhite();
    await expect.element(point(5, 5, "black stone")).toBeVisible();
    setGame();

    services.dropConnections();
    await expect.poll(() => services.received(readGame)).toHaveLength(2);
    await expect.element(page.getByText(RECONNECTING)).not.toBeInTheDocument();

    await expect.element(point(5, 5, "black stone")).toBeVisible();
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

  test("a Game that was left stays disconnected", async () => {
    setGame();
    await openAsBlack();
    await expectText(YOUR_TURN);
    const connectionCount = services.connections.length;

    await page.getByRole("link", { name: "Go" }).click();
    await new Promise((resolve) =>
      setTimeout(resolve, LONGER_THAN_TWO_RETRIES_MILLISECONDS),
    );

    expect(services.connections).toHaveLength(connectionCount);
  });

  test("leaving a Game while the page is reconnecting stops it from trying", async () => {
    setGame();
    await openAsBlack();
    await expectText(YOUR_TURN);
    services.acceptsConnections = false;
    services.dropConnections();
    await expectText(RECONNECTING);

    await page.getByRole("link", { name: "Go" }).click();
    await expect.element(page.getByText(RECONNECTING)).not.toBeInTheDocument();
    const connectionCount = services.connections.length;
    await waitFor(LONGER_THAN_TWO_RETRIES_MILLISECONDS);

    expect(services.connections).toHaveLength(connectionCount);
  });

  test("leaving a Game before it has connected closes the connection once it opens", async () => {
    setGame();
    const answerConnections = services.holdConnections();
    await openAsBlack();
    await expect.poll(() => services.connections).toHaveLength(1);
    const onClose = vi.fn();
    services.connections[0].addEventListener("close", onClose);
    await page.getByRole("link", { name: "Go" }).click();
    await expect.element(page.getByText("Loading…")).not.toBeInTheDocument();

    answerConnections();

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

  test("a preview is gone when the Player's next Turn comes, so one touch can't place a Stone", async () => {
    setGame();
    services.answer(passes, { status: 201, body: pass(1) });
    await openAsBlack();
    await expectText(YOUR_TURN);
    touch(point(2, 2, "empty"));
    await expectText(TAP_AGAIN);

    await passButton().click();
    await expectText("You passed. It's your friend's turn.");
    announce(second);
    await expectText(YOUR_TURN);

    await expect.element(page.getByText(TAP_AGAIN)).not.toBeInTheDocument();
    await expect.element(previewAt(2, 2)).toHaveStyle({ opacity: "0" });
    touch(point(2, 2, "empty"));
    await expectText(TAP_AGAIN);
    expect(services.received(placeStone)).toEqual([]);
  });

  test("a preview is gone while the Player's Pass is being sent", async () => {
    setGame();
    services.answer(passes, { status: 201, body: pass(1) });
    const reply = services.hold(passes);
    await openAsBlack();
    await expectText(YOUR_TURN);
    touch(point(2, 2, "empty"));
    await expectText(TAP_AGAIN);

    await passButton().click();

    await expect.element(page.getByText(TAP_AGAIN)).not.toBeInTheDocument();
    reply();
    await expectText("You passed. It's your friend's turn.");
  });

  test("a preview is gone once the Placement is refused, with the reason", async () => {
    setGame(placement(1, 2, 1), placement(2, 9, 9), placement(3, 1, 2));
    await openAsWhite();
    await expectText(YOUR_TURN);

    touch(point(1, 1, "empty"));
    await expectText(TAP_AGAIN);
    touch(point(1, 1, "empty"));

    await expectText(
      "That Placement would leave your Stones with no Liberties.",
    );
    await expect.element(page.getByText(TAP_AGAIN)).not.toBeInTheDocument();
  });

  test("touching a Point on the Opponent's turn previews nothing", async () => {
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

  test("nothing is previewed under the mouse on the Opponent's turn", async () => {
    setGame();
    await openAsWhite();
    await expectText(OPPONENTS_TURN);

    await point(4, 4, "empty").hover();

    expect(previewAt(4, 4).elements()).toHaveLength(0);
  });

  test("a Player's Capture removes the Opponent's Stone", async () => {
    setGame(...cornerCapture.slice(0, 2));
    services.answer(placeStone, { status: 201, body: cornerCapture[2] });
    await openAsBlack();
    await expect.element(point(1, 1, "white stone")).toBeVisible();

    await point(1, 2, "empty").click();

    await expect.element(point(1, 1, "empty")).toBeVisible();
    await expect.element(point(1, 2, "black stone")).toBeVisible();
  });

  test("an Opponent's Capture removes the Player's Stone", async () => {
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

  test("a Placement that would leave the Player's own String with no Liberties is Self-Capture, and is refused with the reason", async () => {
    setGame(placement(1, 2, 1), placement(2, 9, 9), placement(3, 1, 2));
    await openAsWhite();

    await point(1, 1, "empty").click();

    await expectText(
      "That Placement would leave your Stones with no Liberties.",
    );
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

  test("the Opponent's Pass is announced, and the last Stone stays marked", async () => {
    setGame(first);
    await openAsBlack();
    await expectText(OPPONENTS_TURN);

    announcePass(pass(2));

    await expectText("Your friend passed. It's your turn.");
    await expect
      .element(lastPlaced())
      .toHaveAccessibleName("Column 5, row 5, black stone, last placed");
  });

  test("a Pass gives the Opponent the Turn and leaves the Board unchanged", async () => {
    setGame();
    services.answer(passes, { status: 201, body: pass(1) });
    await openAsBlack();

    await passButton().click();

    await expectText("You passed. It's your friend's turn.");
    expect(allStones().elements()).toHaveLength(0);
    expect(services.received(passes)).toMatchObject([
      { body: { moveNumber: 1 } },
    ]);
  });

  test("a rejected Pass shows the Game as Gameplay has it", async () => {
    setGame();
    services.answer(passes, problem(409, "stale-move-number"));
    await openAsBlack();
    await expectText(YOUR_TURN);
    setGame(first);

    await passButton().click();

    await expectText("Your Pass was not accepted.");
    await expect.element(point(5, 5, "black stone")).toBeVisible();
  });

  test("the message that a Pass was not accepted goes away once the Player passes again", async () => {
    setGame();
    services.answer(passes, problem(409, "stale-move-number"));
    await openAsBlack();
    await passButton().click();
    await expectText("Your Pass was not accepted.");
    services.answer(passes, { status: 201, body: pass(1) });

    await passButton().click();

    await expectText("You passed. It's your friend's turn.");
    await expect
      .element(page.getByText("Your Pass was not accepted."))
      .not.toBeInTheDocument();
  });

  test("Players are told that a Dead Stone Proposal follows when both pass", async () => {
    setGame(first);

    await openAsWhite();

    await expectText(
      "When you both pass, Black proposes which White Stones are dead.",
    );
  });

  test("Pass and Resign cannot be chosen on the Opponent's turn", async () => {
    setGame();

    await openAsWhite();

    await expect.element(passButton()).toBeDisabled();
    await expect.element(resignButton()).toBeDisabled();
  });

  test("resigning asks for confirmation first", async () => {
    setGame();
    await openAsBlack();

    await resignButton().click();

    await expect
      .element(confirmation().getByText("Are you sure?"))
      .toBeVisible();
    expect(services.received(resignations)).toEqual([]);
  });

  test("confirming a Resignation ends the Game, and the Opponent is the Winner", async () => {
    setGame();
    services.answer(resignations, { status: 201, body: resignation(1) });
    await openAsBlack();

    await resignButton().click();
    await confirmation().getByRole("button", { name: "Resign" }).click();

    await expectText("You resigned. Your friend won.");
    expect(services.received(resignations)).toMatchObject([
      { body: { moveNumber: 1 } },
    ]);
  });

  test("a Player who changes their mind has not resigned", async () => {
    setGame();
    await openAsBlack();

    await resignButton().click();
    await confirmation().getByRole("button", { name: "Keep playing" }).click();

    await expect.element(confirmation()).not.toBeInTheDocument();
    await expectText(YOUR_TURN);
    expect(services.received(resignations)).toEqual([]);
  });

  test("pressing Escape when asked to confirm a Resignation goes back to the Game, and nothing is sent", async () => {
    setGame();
    await openAsBlack();
    await resignButton().click();
    await expect.element(confirmation()).toBeVisible();

    await userEvent.keyboard("{Escape}");

    await expect.element(confirmation()).not.toBeInTheDocument();
    await expectText(YOUR_TURN);
    expect(services.received(resignations)).toEqual([]);
  });

  test("a rejected Resignation shows the Game as Gameplay has it", async () => {
    setGame();
    services.answer(resignations, problem(409, "stale-move-number"));
    await openAsBlack();
    await expectText(YOUR_TURN);
    setGame(first);

    await resignButton().click();
    await confirmation().getByRole("button", { name: "Resign" }).click();

    await expectText("Your Resignation was not accepted.");
    await expect.element(point(5, 5, "black stone")).toBeVisible();
  });

  test("a Player is told when their Opponent's Resignation makes them the Winner", async () => {
    setGame();
    await openAsWhite();
    await expectText(OPPONENTS_TURN);

    services.announce({
      type: "PlayerResigned",
      gameId,
      resignation: resignation(1),
    });

    await expectText("Your friend resigned. You won!");
  });

  test("when Black passes and then White passes, both have passed in the same Round, so Black is asked for a Dead Stone Proposal", async () => {
    setGame(pass(1));
    await openAsBlack();
    await expectText("You passed. It's your friend's turn.");

    announcePass(pass(2));

    await expectText(
      "You both passed. Choose the White Stones you think are dead.",
    );
    await expect
      .element(page.getByRole("button", { name: "Propose Dead Stones" }))
      .toBeEnabled();
    await expect.element(passButton()).not.toBeInTheDocument();
  });

  test("the Player who lost is told who the Winner is", async () => {
    setGame(...endedGame);

    await openAsBlack();

    await expectText("Your friend won by 7.5 points.");
  });

  test("Black is the Winner when ahead by more than Komi", async () => {
    setGame(first, pass(2), pass(3), pass(4), proposal(5), acceptance(6));

    await openAsBlack();

    await expectText("You won by 73.5 points.");
  });

  test("when White passes and then Black passes, the Passes are in different Rounds, so the Game continues", async () => {
    setGame(first, pass(2));
    await openAsWhite();
    await expectText("You passed. It's your friend's turn.");

    announcePass(pass(3));

    await expectText("Your friend passed. It's your turn.");
    await expect.element(passButton()).toBeEnabled();
  });

  test("no Move can be made once the Game has ended", async () => {
    setGame(pass(1), pass(2), proposal(3), acceptance(4));
    const usualTitle = document.title;
    await openAsBlack();
    await expectText("Your friend won by 7.5 points.");

    await point(5, 5, "empty").click();

    await expect.element(previewAt(5, 5)).not.toBeInTheDocument();
    await expect.element(passButton()).not.toBeInTheDocument();
    await expect.element(resignButton()).not.toBeInTheDocument();
    await expect
      .element(page.getByText(/When you both pass/))
      .not.toBeInTheDocument();
    expect(services.received(placeStone)).toEqual([]);
    expect(document.title).toBe(usualTitle);
  });

  test("a Game that ended by an Acceptance shows how each Score was reached under Area Scoring", async () => {
    setGame(...endedGame);

    await openAsBlack();

    for (const heading of ["Stones", "Surrounded Points", "Komi", "Total"]) {
      await expect
        .element(page.getByRole("columnheader", { name: heading, exact: true }))
        .toBeVisible();
    }
    for (const row of ["Black 2 1 – 3", "White 2 1 7.5 10.5"]) {
      await expect
        .element(page.getByRole("row", { name: row, exact: true }))
        .toBeVisible();
    }
  });

  test("a Game that ended by Resignation has no Scores", async () => {
    setGame(...passedGame.slice(0, 4), resignation(5));

    await openAsBlack();

    await expectText("You resigned. Your friend won.");
    await expect.element(page.getByRole("table")).not.toBeInTheDocument();
  });

  test("a Game in progress shows no score", async () => {
    setGame(...passedGame.slice(0, 5));

    await openAsBlack();

    await expectText("You passed. It's your friend's turn.");
    await expect.element(page.getByRole("table")).not.toBeInTheDocument();
  });

  test("each empty Point surrounded by one Color is marked as counting toward that Color's Score", async () => {
    setGame(...endedGame);

    await openAsBlack();

    const blackPoint = page.getByRole("button", {
      name: "Column 1, row 1, empty, counts toward Black",
    });
    const whitePoint = page.getByRole("button", {
      name: "Column 9, row 9, empty, counts toward White",
    });
    const mark = page.getByTestId("surrounded-mark");
    await expect
      .element(blackPoint.getByTestId("surrounded-mark"))
      .toHaveAttribute("data-color", "black");
    await expect
      .element(whitePoint.getByTestId("surrounded-mark"))
      .toHaveAttribute("data-color", "white");
    expect(mark.elements()).toHaveLength(2);
  });

  test("each mark on a surrounded Point has the Color that the Point counts toward", async () => {
    setGame(...endedGame);

    await openAsBlack();

    const blackPoint = page.getByRole("button", {
      name: "Column 1, row 1, empty, counts toward Black",
    });
    const whitePoint = page.getByRole("button", {
      name: "Column 9, row 9, empty, counts toward White",
    });
    await expect.element(blackPoint).toBeVisible();
    expect(await shadeOfMarkAt(blackPoint)).toBe("black");
    expect(await shadeOfMarkAt(whitePoint)).toBe("white");
  });

  test("a Game that ended without Dead Stones doesn't mention any", async () => {
    setGame(...endedGame);

    await openAsBlack();

    await expect.element(page.getByRole("table")).toBeVisible();
    await expect
      .element(page.getByText(/Dead Stones? (was|were) removed/))
      .not.toBeInTheDocument();
  });

  test("a Game that ended with one Dead Stone says that it was removed", async () => {
    setGame(...threeWhiteStrings, proposal(9, [9, 9]), acceptance(10));

    await openAsBlack();

    await expectText("1 Dead Stone was removed.");
  });

  test("no Point is marked once a Player has resigned", async () => {
    setGame(...passedGame.slice(0, 4), resignation(5));

    await openAsBlack();

    await expect.element(point(1, 1, "empty")).toBeVisible();
    expect(page.getByTestId("surrounded-mark").elements()).toHaveLength(0);
  });

  test("a Game names the Opponent", async () => {
    setGame();
    setPlayer(blackPlayerId, "ada.lovelace");

    await openAsWhite();

    await expectText("You play White against ada.lovelace.");
    await expectText("It's ada.lovelace's turn.");
  });

  test.each([
    { moves: [pass(1)], text: "ada.lovelace passed. It's your turn." },
    { moves: [resignation(1)], text: "ada.lovelace resigned. You won!" },
    {
      moves: [first, second, resignation(3)],
      text: "ada.lovelace resigned. You won!",
    },
    {
      moves: [first, resignation(2)],
      text: "You resigned. ada.lovelace won.",
    },
    {
      moves: [first, pass(2)],
      text: "You passed. It's ada.lovelace's turn.",
    },
  ])(
    'the Opponent is named in the message "$text"',
    async ({ moves, text }) => {
      setGame(...moves);
      setPlayer(blackPlayerId, "ada.lovelace");

      await openAsWhite();

      await expectText(text);
    },
  );

  test("an Opponent who won is named", async () => {
    setGame(...endedGame);
    setPlayer(whitePlayerId, "ada.lovelace");

    await openAsBlack();

    await expectText("ada.lovelace won by 7.5 points.");
  });

  test("confirming a Resignation names who would win", async () => {
    setGame();
    setPlayer(whitePlayerId, "ada.lovelace");
    await openAsBlack();
    await expectText("You play Black against ada.lovelace.");

    await resignButton().click();

    await expect
      .element(
        confirmation().getByText(
          "If you resign, the Game ends and ada.lovelace wins.",
        ),
      )
      .toBeVisible();
  });

  test("a Game can be played before the Opponent's name arrives", async () => {
    setGame();
    setPlayer(whitePlayerId, "ada.lovelace");
    services.answer(placeStone, { status: 201, body: first });
    const letNameArrive = services.hold(`GET /players/${whitePlayerId}`);
    await openAsBlack();
    await expectText("You play Black against your friend.");

    await point(5, 5, "empty").click();
    await expectText("It's your friend's turn.");
    letNameArrive();

    await expectText("It's ada.lovelace's turn.");
  });

  test("a Game can be played when the Opponent's name can't be read", async () => {
    setGame();
    services.answer(
      `GET /players/${whitePlayerId}`,
      problem(401, "unauthenticated"),
    );
    services.answer(placeStone, { status: 201, body: first });
    await openAsBlack();

    await point(5, 5, "empty").click();

    await expectText("It's your friend's turn.");
  });

  test("choosing a White Stone marks its whole String as Candidates", async () => {
    setGame(...proposalDue);
    await openAsBlack();

    await point(9, 8, "white stone").click();

    await expect.element(markedPoint(9, 8)).toBeVisible();
    await expect.element(markedPoint(9, 9)).toBeVisible();
    expect(markedDead().elements()).toHaveLength(2);
  });

  test("choosing a marked Stone again unmarks its whole String", async () => {
    setGame(...proposalDue);
    await openAsBlack();
    await point(9, 8, "white stone").click();
    await expect.element(markedPoint(9, 9)).toBeVisible();

    await markedPoint(9, 9).click();

    await expect.element(point(9, 8, "white stone")).toBeVisible();
    expect(markedDead().elements()).toHaveLength(0);
  });

  test("Black can mark several Strings, and unmarking one leaves the others marked", async () => {
    setGame(...threeWhiteStrings);
    await openAsBlack();

    await point(9, 9, "white stone").click();
    await point(9, 5, "white stone").click();
    await point(5, 9, "white stone").click();
    await expect.element(markedPoint(5, 9)).toBeVisible();
    expect(markedDead().elements()).toHaveLength(3);
    await markedPoint(9, 5).click();

    await expect.element(point(9, 5, "white stone")).toBeVisible();
    await expect.element(markedPoint(9, 9)).toBeVisible();
    await expect.element(markedPoint(5, 9)).toBeVisible();
  });

  test("Black cannot choose a Black Stone as a Candidate, and is told why", async () => {
    setGame(...proposalDue);
    await openAsBlack();

    await point(1, 2, "black stone").click();

    await expectText("Only your Opponent's Stones can be marked dead.");
    expect(markedDead().elements()).toHaveLength(0);
  });

  test("Black cannot choose an empty Point as a Candidate, and is told why", async () => {
    setGame(...proposalDue);
    await openAsBlack();

    await point(5, 5, "empty").click();

    await expectText("There is no Stone on that Point.");
    expect(markedDead().elements()).toHaveLength(0);
  });

  test("a rejected Dead Stone Proposal is explained, and Black can propose again", async () => {
    setGame(...proposalDue);
    services.answer(proposals, problem(409, "stale-move-number"));
    await openAsBlack();

    await proposeButton().click();

    await expectText("Your Dead Stone Proposal was not accepted.");
    await expect.element(proposeButton()).toBeEnabled();
  });

  test("Propose Dead Stones sends Black's Candidates to White", async () => {
    setGame(...proposalDue);
    services.answer(proposals, {
      status: 201,
      body: proposal(7, [9, 8], [9, 9]),
    });
    await openAsBlack();
    await point(9, 8, "white stone").click();

    await proposeButton().click();

    await expectText(
      "You proposed Dead Stones. It's your friend's turn to accept or dispute.",
    );
    const [{ body }] = services.received(proposals);
    const { moveNumber, candidates } = body as {
      moveNumber: number;
      candidates: object[];
    };
    expect(moveNumber).toBe(7);
    expect(candidates).toHaveLength(2);
    expect(candidates).toEqual(
      expect.arrayContaining([
        { column: 9, row: 8 },
        { column: 9, row: 9 },
      ]),
    );
  });

  test("White waits for Black's Dead Stone Proposal", async () => {
    setGame(...proposalDue);

    await openAsWhite();

    await expectText(
      "You both passed. It's your friend's turn to propose the Dead Stones.",
    );
    await expect.element(proposeButton()).not.toBeInTheDocument();
    await point(9, 8, "white stone").click();
    expect(markedDead().elements()).toHaveLength(0);
  });

  test("White sees Black's Candidates marked, and an Acceptance ends the Game", async () => {
    setGame(...whiteGroupProposed);
    services.answer(acceptances, { status: 201, body: acceptance(8) });
    await openAsWhite();
    await expectText(
      "Your friend proposed Dead Stones. It's your turn to accept or dispute.",
    );
    expect(markedDead().elements()).toHaveLength(2);

    await acceptButton().click();

    await expectText("Your friend won by 73.5 points.");
    await expect
      .element(
        page.getByRole("button", {
          name: "Column 9, row 9, dead white stone, counts toward Black",
        }),
      )
      .toBeVisible();
    await expectText("2 Dead Stones were removed.");
    expect(services.received(acceptances)).toMatchObject([
      { body: { moveNumber: 8 } },
    ]);
  });

  test("a Dispute continues the Game with every Stone still on the Board", async () => {
    setGame(...whiteGroupProposed);
    services.answer(disputes, { status: 201, body: dispute(8) });
    await openAsWhite();

    await disputeButton().click();

    await expectText("You disputed the Dead Stones. It's your friend's turn.");
    expect(markedDead().elements()).toHaveLength(0);
    await expect.element(point(9, 9, "white stone")).toBeVisible();
  });

  test("Black waits for White's answer", async () => {
    setGame(...whiteGroupProposed);

    await openAsBlack();

    await expectText(
      "You proposed Dead Stones. It's your friend's turn to accept or dispute.",
    );
    expect(markedDead().elements()).toHaveLength(2);
    await expect.element(acceptButton()).not.toBeInTheDocument();
  });

  test("White is told when Black makes a Dead Stone Proposal", async () => {
    setGame(...proposalDue);
    await openAsWhite();
    await expectText(/It's your friend's turn to propose/);

    services.announce({
      type: "DeadStonesProposed",
      gameId,
      proposal: proposal(7, [9, 8]),
    });

    await expectText(
      "Your friend proposed Dead Stones. It's your turn to accept or dispute.",
    );
    expect(markedDead().elements()).toHaveLength(2);
  });

  test("Black is told when White's Acceptance ends the Game", async () => {
    setGame(...whiteGroupProposed);
    await openAsBlack();
    await expectText(/It's your friend's turn to accept/);

    services.announce({
      type: "CandidatesAccepted",
      gameId,
      acceptance: acceptance(8),
    });

    await expectText("You won by 73.5 points.");
  });

  test("Black is told of White's Dispute, and has the next Turn", async () => {
    setGame(...whiteGroupProposed);
    await openAsBlack();
    await expectText(/It's your friend's turn to accept/);

    services.announce({
      type: "CandidatesDisputed",
      gameId,
      dispute: dispute(8),
    });

    await expectText("Your friend disputed the Dead Stones. It's your turn.");
    await expect.element(passButton()).toBeEnabled();
    await expectText(
      "After the Dispute, every Stone left on the Board counts when you both pass.",
    );
  });

  describe("After Black proposes White's dead Stones", () => {
    describe("White's answer", () => {
      test("can mark Black Stones dead too, which the Acceptance sends", async () => {
        setGame(...whiteGroupProposed);
        services.answer(acceptances, {
          status: 201,
          body: acceptanceMarking(8, [1, 2]),
        });
        await openAsWhite();

        await point(1, 2, "black stone").click();
        await expect.element(markedStone(1, 2, "black")).toBeVisible();
        await acceptButton().click();

        await expectText(
          "You accepted, and marked Black Stones dead. It's your friend's turn to accept or dispute.",
        );
        expect(services.received(acceptances)).toMatchObject([
          { body: { moveNumber: 8, candidates: [{ column: 1, row: 2 }] } },
        ]);
      });

      test("cannot mark White's own Stones dead, with the reason", async () => {
        setGame(...whiteGroupProposed);
        await openAsWhite();
        await expect.element(markedPoint(9, 9)).toBeVisible();

        await markedPoint(9, 9).click();

        await expectText("Only your Opponent's Stones can be marked dead.");
        expect(markedDead().elements()).toHaveLength(2);
      });

      test("comes with an explanation that White may mark Black Stones too, and of what each choice does", async () => {
        setGame(...whiteGroupProposed);

        await openAsWhite();

        await expectText(
          /You may also mark Black Stones you think are dead.*If you dispute, the Game goes on/,
        );
      });

      test.each([
        {
          answer: "Acceptance",
          request: acceptances,
          answerButton: acceptButton,
        },
        { answer: "Dispute", request: disputes, answerButton: disputeButton },
      ])(
        "is explained when Gameplay rejects the $answer, and White can answer again",
        async ({ answer, request, answerButton }) => {
          setGame(...whiteGroupProposed);
          services.answer(request, problem(409, "stale-move-number"));
          await openAsWhite();

          await answerButton().click();

          await expectText(`Your ${answer} was not accepted.`);
          await expect.element(answerButton()).toBeEnabled();
        },
      );

      test("can clear a Black Stone it marked", async () => {
        setGame(...whiteGroupProposed);
        await openAsWhite();
        await point(1, 2, "black stone").click();
        await expect.element(markedStone(1, 2, "black")).toBeVisible();

        await markedStone(1, 2, "black").click();

        await expect.element(point(1, 2, "black stone")).toBeVisible();
        expect(markedDead().elements()).toHaveLength(2);
      });
    });
  });

  describe("After White accepts Black's proposal and marks Black Stones dead", () => {
    const whiteMarkedBlack = [
      ...whiteGroupProposed,
      acceptanceMarking(8, [1, 2]),
    ];

    test("a cross that stands out is drawn on each marked Stone, and on no other", async () => {
      setGame(...whiteMarkedBlack);

      await openAsBlack();

      await expect.element(markedStone(1, 2, "black")).toBeVisible();
      expect(page.getByTestId("dead-mark").elements()).toHaveLength(3);
      expect(await shadeOfMarkAt(markedStone(1, 2, "black"))).toBe("white");
      expect(await shadeOfMarkAt(markedStone(9, 9, "white"))).toBe("black");
      expect(await shadeOfMarkAt(point(2, 1, "black stone"))).toBe("black");
    });

    test("once Black accepts, only the removed Stones stay on the Board, faded", async () => {
      setGame(...whiteMarkedBlack, acceptance(9, "black"));

      await openAsBlack();

      await expectText("3 Dead Stones were removed.");
      const removed = page.getByTestId("removed-dead-stone");
      expect(removed.elements()).toHaveLength(3);
      for (const name of [
        /^Column 1, row 2, dead black stone/,
        /^Column 9, row 8, dead white stone/,
        /^Column 9, row 9, dead white stone/,
      ]) {
        await expect
          .element(
            page
              .getByRole("button", { name })
              .getByTestId("removed-dead-stone"),
          )
          .toHaveStyle({ opacity: "0.4" });
      }
    });

    describe("Black's answer to White's marked Stones", () => {
      test("is asked for, with both Players' marked Stones shown", async () => {
        setGame(...whiteMarkedBlack);

        await openAsBlack();

        await expectText(
          "Your friend accepted, and marked Black Stones dead. It's your turn to accept or dispute.",
        );
        expect(markedDead().elements()).toHaveLength(3);
        await expect.element(markedStone(1, 2, "black")).toBeVisible();
      });

      test("comes with an explanation of what each choice does, and no offer to mark more Stones", async () => {
        setGame(...whiteMarkedBlack);

        await openAsBlack();

        await expectText(
          /If you accept, every marked Stone is removed.*If you dispute, none are removed and you play next/,
        );
        await expect
          .element(page.getByText(/You may also mark/))
          .not.toBeInTheDocument();
      });

      test("can accept them, which ends the Game with all of them removed", async () => {
        setGame(...whiteMarkedBlack);
        services.answer(acceptances, {
          status: 201,
          body: acceptance(9, "black"),
        });
        await openAsBlack();

        await acceptButton().click();

        await expectText("You won by 73.5 points.");
        await expectText("3 Dead Stones were removed.");
        await expect
          .element(
            page.getByRole("button", {
              name: "Column 1, row 2, dead black stone, counts toward Black",
            }),
          )
          .toBeVisible();
        expect(services.received(acceptances)).toMatchObject([
          { body: { moveNumber: 9 } },
        ]);
      });

      test("can dispute them, which gives Black the next Turn", async () => {
        setGame(...whiteMarkedBlack);
        services.answer(disputes, { status: 201, body: dispute(9, "black") });
        await openAsBlack();

        await disputeButton().click();

        await expectText("You disputed the Dead Stones. It's your turn.");
        expect(markedDead().elements()).toHaveLength(0);
        await expect.element(passButton()).toBeEnabled();
      });
    });

    test("White waits for Black's answer", async () => {
      setGame(...whiteMarkedBlack);

      await openAsWhite();

      await expectText(
        "You accepted, and marked Black Stones dead. It's your friend's turn to accept or dispute.",
      );
      expect(markedDead().elements()).toHaveLength(3);
      await expect.element(acceptButton()).not.toBeInTheDocument();
    });

    test("Black's Dispute is announced to White, and Black plays on", async () => {
      setGame(...whiteMarkedBlack);
      await openAsWhite();
      await expectText(/It's your friend's turn to accept/);

      services.announce({
        type: "CandidatesDisputed",
        gameId,
        dispute: dispute(9, "black"),
      });

      await expectText(
        "Your friend disputed the Dead Stones. It's your friend's turn.",
      );
      await expect.element(passButton()).toBeDisabled();
    });
  });

  test("after a Dispute, the Game ends when both Players pass in the same Round, and every Stone on the Board counts", async () => {
    setGame(...whiteGroupProposed, dispute(8), pass(9), pass(10));

    await openAsBlack();

    await expectText("Your friend won by 6.5 points.");
    await expect.element(point(9, 9, "white stone")).toBeVisible();
  });

  test("each Player's captured Stones are counted", async () => {
    setGame(...bothCapture.slice(0, 3));

    await openAsBlack();

    await expectText("You have captured 1 Stone.");
    await expectText("Your friend has captured 0 Stones.");
    await expectText("Captured Stones are not part of the score.");
  });

  test("a Capture announced by the Opponent is counted", async () => {
    setGame(...bothCapture.slice(0, 5));
    await openAsBlack();
    await expectText("Your friend has captured 0 Stones.");

    announce(bothCapture[5]);

    await expectText("Your friend has captured 1 Stone.");
  });

  test("captured Stones stay counted once the Game is scored", async () => {
    setGame(...bothCapture, pass(7), pass(8), proposal(9), acceptance(10));

    await openAsWhite();

    await expect.element(page.getByRole("table")).toBeVisible();
    await expectText("You have captured 1 Stone.");
  });
});
