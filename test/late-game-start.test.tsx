import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const gameId = crypto.randomUUID();
const blackPlayerId = crypto.randomUUID();
const whitePlayerId = crypto.randomUUID();
const gamePath = `/games/${gameId}`;
const readGame = `GET ${gamePath}`;
const readGameStart = `GET ${gamePath}/start`;
const ACCEPTED_AT = "2026-12-22T09:00:00.000Z";

const TAKING_LONGER =
  "This Game is taking longer than usual to start. It will open here when it's ready, or you can come back later.";
const CALLED_OFF =
  "This Game couldn't be started, so it was called off. Please create a new Challenge.";
const NO_SUCH_GAME = "There is no such Game.";
const LOADING = "Loading…";
const YOUR_TURN = "It's your turn.";

const OVER_30_SECONDS = 31_000;
/** The page waits up to 2 seconds before each of its first tries. */
const SEVERAL_TRIES = { timeout: 5_000 };
/** Longer than any request that would follow at once takes to be sent. */
const MOMENT_MILLISECONDS = 150;

let services: FakeServices;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  services = new FakeServices();
  services.acceptsConnections = false;
  services.answer(readGame, problem(404, "game-not-found"));
  services.answer(`GET ${gamePath}/rematch`, { status: 200, body: {} });
  for (const playerId of [blackPlayerId, whitePlayerId]) {
    services.answer(`GET /players/${playerId}`, {
      status: 200,
      body: { playerId },
    });
  }
});

afterEach(() => {
  vi.useRealTimers();
});

function setGameStart(canStillStart: boolean): void {
  services.answer(readGameStart, {
    status: 200,
    body: { gameId, startedAt: ACCEPTED_AT, canStillStart },
  });
}

function createGame(): void {
  services.acceptsConnections = true;
  services.answer(readGame, {
    status: 200,
    body: {
      gameId,
      blackPlayerId,
      whitePlayerId,
      boardSize: 9,
      startedAt: ACCEPTED_AT,
      moves: [],
    },
  });
}

async function openGamePage(): Promise<void> {
  await openPage(gamePath, blackPlayerId);
  await triesAgain();
}

async function triesAgain(): Promise<void> {
  const triesSoFar = services.received(readGame).length;
  await expect
    .poll(() => services.received(readGame).length, SEVERAL_TRIES)
    .toBeGreaterThan(triesSoFar);
}

function waitOver30Seconds(): void {
  vi.setSystemTime(Date.now() + OVER_30_SECONDS);
}

function pause(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function expectMessage(message: string): Promise<void> {
  await expect.element(page.getByText(message), SEVERAL_TRIES).toBeVisible();
}

describe("After a Challenge is accepted, while its Game hasn't been created yet", () => {
  test("for the first 30 seconds the Game's page says that it's loading", async () => {
    setGameStart(true);

    await openGamePage();

    await expectMessage(LOADING);
    expect(services.received(readGameStart)).toHaveLength(0);
  });

  test("after 30 seconds the Game's page says that the Game is taking longer than usual to start", async () => {
    setGameStart(true);
    await openGamePage();

    waitOver30Seconds();

    await expectMessage(TAKING_LONGER);
  });

  test("the Game opens by itself as soon as it's created, without reloading the page", async () => {
    setGameStart(true);
    await openGamePage();
    waitOver30Seconds();
    await expectMessage(TAKING_LONGER);

    createGame();

    await expectMessage(YOUR_TURN);
    await expect.element(page.getByText(TAKING_LONGER)).not.toBeInTheDocument();
  }, 15_000);

  test("if the site can't find out whether the Game was started, the page keeps trying, and doesn't say that there is no such Game", async () => {
    const logWarning = vi.spyOn(console, "warn").mockReturnValue();
    services.breakRequest(readGameStart);
    await openGamePage();
    waitOver30Seconds();
    await expect
      .poll(() => services.received(readGameStart).length, SEVERAL_TRIES)
      .toBeGreaterThan(0);

    await triesAgain();

    await expectMessage(LOADING);
    expect(logWarning).toHaveBeenCalledWith(
      expect.objectContaining({ message: expect.stringContaining("/start") }),
    );
    createGame();
    await expectMessage(YOUR_TURN);
  }, 20_000);
});

describe("When a Game couldn't be created within 20 hours of its Challenge being accepted", () => {
  test("the Game's page says that it was called off, and to create a new Challenge", async () => {
    setGameStart(false);
    await openGamePage();

    waitOver30Seconds();

    await expectMessage(CALLED_OFF);
  });

  test("the Game's page stops checking for the Game", async () => {
    setGameStart(false);
    await openGamePage();
    waitOver30Seconds();
    await expectMessage(CALLED_OFF);
    const triesSoFar = services.received(readGame).length;

    await pause(2_500);

    expect(services.received(readGame)).toHaveLength(triesSoFar);
  }, 10_000);

  test("a Game created at the last moment opens, and isn't called off", async () => {
    setGameStart(false);
    const answerGameStart = services.hold(readGameStart);
    await openGamePage();
    waitOver30Seconds();
    await expect
      .poll(() => services.received(readGameStart).length, SEVERAL_TRIES)
      .toBeGreaterThan(0);

    createGame();
    answerGameStart();

    await expectMessage(YOUR_TURN);
    await expect.element(page.getByText(CALLED_OFF)).not.toBeInTheDocument();
  }, 10_000);

  test("if the last check for the Game fails, such as during an outage, the page keeps trying and doesn't say that it was called off", async () => {
    setGameStart(false);
    const answerGameStart = services.hold(readGameStart);
    await openGamePage();
    waitOver30Seconds();
    await expect
      .poll(() => services.received(readGameStart).length, SEVERAL_TRIES)
      .toBeGreaterThan(0);

    services.breakRequest(readGame);
    answerGameStart();
    await pause(MOMENT_MILLISECONDS);

    await expect.element(page.getByText(CALLED_OFF)).not.toBeInTheDocument();
    createGame();
    await expectMessage(YOUR_TURN);
  }, 15_000);
});

describe("When no Challenge led to a Game, such as at a mistyped address", () => {
  test("after 30 seconds the page says that there is no such Game", async () => {
    services.answer(readGameStart, problem(404, "game-not-found"));
    await openGamePage();

    waitOver30Seconds();

    await expectMessage(NO_SUCH_GAME);
  });
});

describe("When someone opens the page of other Players' Game before it's created", () => {
  test("after 30 seconds the page says that they don't play in it", async () => {
    services.answer(readGameStart, problem(403, "not-your-game"));
    await openGamePage();

    waitOver30Seconds();

    await expectMessage("You don't play in this Game.");
  });
});
