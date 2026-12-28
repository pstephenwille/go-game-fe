import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const endedGameId = crypto.randomUUID();
const newGameId = crypto.randomUUID();
const adaId = crypto.randomUUID();
const graceId = crypto.randomUUID();

const GAME_STARTED_AT = "2026-12-24T09:00:00.000Z";
const REMATCH_CHECK_MILLISECONDS = 5000;
const MINUTE_MILLISECONDS = 60_000;

const endedGamePath = `/games/${endedGameId}`;
const newGamePath = `/games/${newGameId}`;
const yourGamesPath = "/games";
const readRematch = `GET ${endedGamePath}/rematch`;
const offerRematch = `POST ${endedGamePath}/rematch`;
const cancelRematch = `DELETE ${endedGamePath}/rematch`;
const acceptRematch = `POST ${endedGamePath}/rematch/acceptance`;
const declineRematch = `POST ${endedGamePath}/rematch/decline`;

const offerFromAda = {
  status: "pending",
  endedGameId,
  boardSize: 9,
  creatorPlayerId: adaId,
  opponentPlayerId: graceId,
  createdAt: "2026-12-24T10:00:00.000Z",
};
const declinedByGrace = { ...offerFromAda, status: "declined" };
const acceptedByGrace = {
  status: "accepted",
  endedGameId,
  boardSize: 9,
  gameId: newGameId,
  color: "black",
};

let services: FakeServices;

function gameRecord(gameId: string, moves: object[] = []) {
  return {
    gameId,
    blackPlayerId: adaId,
    whitePlayerId: graceId,
    boardSize: 9,
    startedAt: GAME_STARTED_AT,
    moves,
  };
}

function setGame(gameId: string, ...moves: object[]): void {
  services.answer(`GET /games/${gameId}`, {
    status: 200,
    body: gameRecord(gameId, moves),
  });
}

function setWaitingRematches(...rematches: object[]): void {
  services.answer("GET /rematches", { status: 200, body: { rematches } });
}

function setLatestRematch(rematch?: object): void {
  services.answer(readRematch, { status: 200, body: { rematch } });
}

const failureMessage = () => page.getByText("That didn't work. Try again.");

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const link = (name: string) => page.getByRole("link", { name, exact: false });

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

/** Lets the page's next check for a Rematch happen without waiting for it. */
function letRematchCheckComeDue(): void {
  vi.advanceTimersByTime(REMATCH_CHECK_MILLISECONDS);
}

/** Counts only after any check that came due has had time to be sent. */
async function countRematchChecks(): Promise<number> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  return services.received(readRematch).length;
}

function setGameEndedMinutesAgo(minutes: number): void {
  const endedAt = new Date(Date.now() - minutes * MINUTE_MILLISECONDS);
  setGame(endedGameId, {
    type: "resignation",
    moveNumber: 1,
    color: "black",
    madeAt: endedAt.toISOString(),
  });
}

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  services = new FakeServices();
  for (const [playerId, playerName] of [
    [adaId, "Ada.Lovelace"],
    [graceId, "Grace.Hopper"],
  ]) {
    services.answer(`GET /players/${playerId}`, {
      status: 200,
      body: { playerId, playerName },
    });
  }
  setGameEndedMinutesAgo(1);
  setGame(newGameId);
  setLatestRematch();
});

describe("While a Game is still being played", () => {
  it("neither Player is offered a Rematch", async () => {
    await openPage(newGamePath, adaId);

    await expect.element(button("Resign")).toBeVisible();
    await expect.element(button("Rematch")).not.toBeInTheDocument();
  });
});

describe("After a Game between Ada and Grace ends", () => {
  it.each([
    ["Ada", adaId],
    ["Grace", graceId],
  ])("%s sees a Rematch button", async (_name, playerId) => {
    await openPage(endedGamePath, playerId);

    await expect.element(button("Rematch")).toBeVisible();
  });

  it("Ada can offer Grace a Rematch, and is told that it waits for an answer", async () => {
    services.answer(offerRematch, { status: 201, body: offerFromAda });
    await openPage(endedGamePath, adaId);

    await button("Rematch").click();

    await expectText("Waiting for Grace.Hopper to answer your Rematch.");
    await expect.element(button("Rematch")).not.toBeInTheDocument();
  });

  it("Ada goes straight to the new Game if Grace had just offered one too", async () => {
    services.answer(offerRematch, { status: 200, body: acceptedByGrace });
    const opened = await openPage(endedGamePath, adaId);

    await button("Rematch").click();

    await expect.poll(() => opened.path()).toBe(newGamePath);
  });

  it("only an offer that fails says to try again, and it keeps the button", async () => {
    services.answer(offerRematch, problem(401, "unauthenticated"));
    await openPage(endedGamePath, adaId);
    await expect.element(button("Rematch")).toBeVisible();
    await expect.element(failureMessage()).not.toBeInTheDocument();

    await button("Rematch").click();

    await expect.element(failureMessage()).toBeVisible();
    await expect.element(button("Rematch")).toBeVisible();
  });
});

describe("When Ada goes to the new Game while the ended one is still being read", () => {
  it("the ended Game doesn't appear on the new Game's page", async () => {
    services.answer(offerRematch, { status: 200, body: acceptedByGrace });
    const opened = await openPage(endedGamePath, adaId);
    await expect.element(button("Rematch")).toBeVisible();
    const readEndedGame = `GET ${endedGamePath}`;
    const reply = services.hold(readEndedGame);
    services.dropConnections();
    await expect
      .poll(() => services.received(readEndedGame).length)
      .toBeGreaterThan(1);

    await button("Rematch").click();
    await expect.poll(() => opened.path()).toBe(newGamePath);
    await expect.element(button("Resign")).toBeVisible();
    reply();
    await new Promise((resolve) => setTimeout(resolve, 150));

    await expect.element(button("Resign")).toBeVisible();
    await expect.element(button("Rematch")).not.toBeInTheDocument();
  });
});

describe("When Ada goes to the new Game while the site is still connecting to it", () => {
  it("the ended Game doesn't stay on the page", async () => {
    services.answer(offerRematch, { status: 200, body: acceptedByGrace });
    const opened = await openPage(endedGamePath, adaId);
    await expectText("You resigned. Grace.Hopper won.");
    const letConnect = services.holdConnections();

    await button("Rematch").click();
    await expect.poll(() => opened.path()).toBe(newGamePath);

    await expectText("Loading…");
    await expect
      .element(page.getByText("You resigned. Grace.Hopper won."))
      .not.toBeInTheDocument();
    letConnect();
    await expect.element(button("Resign")).toBeVisible();
  });
});

describe("While Ada waits for Grace to answer a Rematch", () => {
  beforeEach(() => setLatestRematch(offerFromAda));

  it("Ada is told once Grace declines, and can offer another", async () => {
    await openPage(endedGamePath, adaId);
    await expectText("Waiting for Grace.Hopper to answer your Rematch.");

    setLatestRematch(declinedByGrace);
    letRematchCheckComeDue();

    await expectText("Grace.Hopper declined a Rematch.");
    await expect.element(button("Rematch")).toBeVisible();
  });

  it("Ada can cancel it, which brings the Rematch button back", async () => {
    services.answer(cancelRematch, { status: 204, body: {} });
    await openPage(endedGamePath, adaId);
    await expect.element(button("Cancel")).toBeVisible();
    setLatestRematch();

    await button("Cancel").click();

    await expect.element(button("Rematch")).toBeVisible();
    expect(services.received(cancelRematch)).toHaveLength(1);
    await expect.element(failureMessage()).not.toBeInTheDocument();
  });

  it("Ada goes to the new Game when canceling just after Grace accepted", async () => {
    services.answer(cancelRematch, problem(409, "challenge-already-accepted"));
    const opened = await openPage(endedGamePath, adaId);
    await expect.element(button("Cancel")).toBeVisible();
    setLatestRematch(acceptedByGrace);

    await button("Cancel").click();

    await expect.poll(() => opened.path()).toBe(newGamePath);
  });
});

describe("When Ada offers a Rematch, Grace, who has the ended Game open", () => {
  it("sees the offer without doing anything, if the Game ended less than 5 minutes ago", async () => {
    setGameEndedMinutesAgo(4);
    await openPage(endedGamePath, graceId);
    await expect.element(button("Rematch")).toBeVisible();

    setLatestRematch(offerFromAda);
    letRematchCheckComeDue();

    await expectText("Ada.Lovelace offers you a Rematch.");
    await expect.element(button("Rematch")).not.toBeInTheDocument();
  });

  it("can accept it, which opens the new Game", async () => {
    setLatestRematch(offerFromAda);
    services.answer(acceptRematch, {
      status: 200,
      body: { ...acceptedByGrace, color: "white" },
    });
    const opened = await openPage(endedGamePath, graceId);

    await button("Accept").click();

    await expect.poll(() => opened.path()).toBe(newGamePath);
  });

  it("can decline it, and can still offer one", async () => {
    setLatestRematch(offerFromAda);
    services.answer(declineRematch, { status: 200, body: declinedByGrace });
    await openPage(endedGamePath, graceId);
    await expect.element(button("Decline")).toBeVisible();
    setLatestRematch(declinedByGrace);

    await button("Decline").click();

    await expectText("You declined a Rematch.");
    await expect.element(button("Rematch")).toBeVisible();
    expect(services.received(declineRematch)).toHaveLength(1);
  });

  it("sees the Rematch button again if Ada cancels before Grace accepts", async () => {
    setLatestRematch(offerFromAda);
    services.answer(acceptRematch, problem(404, "challenge-not-found"));
    await openPage(endedGamePath, graceId);
    await expect.element(button("Accept")).toBeVisible();
    setLatestRematch();

    await button("Accept").click();

    await expect.element(button("Rematch")).toBeVisible();
    await expect.element(failureMessage()).not.toBeInTheDocument();
  });
});

describe("When Ada offers a Rematch while Grace doesn't have the ended Game open", () => {
  it("Grace can choose the offer in Your Games, which opens the ended Game, and accept it there, which opens the new Game", async () => {
    setWaitingRematches(offerFromAda);
    setLatestRematch(offerFromAda);
    services.answer(acceptRematch, {
      status: 200,
      body: { ...acceptedByGrace, color: "white" },
    });
    const opened = await openPage(yourGamesPath, graceId);

    await link("Ada.Lovelace offers you a Rematch.").click();
    await expect.poll(() => opened.path()).toBe(endedGamePath);
    await button("Accept").click();

    await expectText("You play White against Ada.Lovelace.");
    await expect.element(button("Resign")).toBeVisible();
    expect(opened.path()).toBe(newGamePath);
  });
});

describe("After Grace accepts Ada's Rematch", () => {
  it("Ada goes to the new Game without doing anything, but only if Ada has the ended Game open", async () => {
    setLatestRematch(offerFromAda);
    const opened = await openPage(endedGamePath, adaId);
    await expectText("Waiting for Grace.Hopper to answer your Rematch.");

    setLatestRematch(acceptedByGrace);
    letRematchCheckComeDue();

    await expect.poll(() => opened.path()).toBe(newGamePath);
  });

  it("Ada stays on Your Games, and isn't taken to the new Game, if Ada has left the ended Game for Your Games", async () => {
    setWaitingRematches(offerFromAda);
    setLatestRematch(offerFromAda);
    const opened = await openPage(endedGamePath, adaId);
    await expectText("Waiting for Grace.Hopper to answer your Rematch.");
    await button("Menu").click();
    await page.getByRole("menuitem", { name: "Your Games" }).click();
    await expect.poll(() => opened.path()).toBe(yourGamesPath);

    setLatestRematch(acceptedByGrace);
    letRematchCheckComeDue();

    expect(opened.path()).toBe(yourGamesPath);
  });

  it("Ada can open the new Game by choosing it in Your Games", async () => {
    services.answer("GET /games", {
      status: 200,
      body: {
        games: [{ game: gameRecord(newGameId), lastPlayedAt: GAME_STARTED_AT }],
      },
    });
    const opened = await openPage(yourGamesPath, adaId);

    await link("Grace.Hopper").click();

    await expectText("You play Black against Grace.Hopper.");
    await expect.element(button("Resign")).toBeVisible();
    expect(opened.path()).toBe(newGamePath);
  });
});

describe("When Ada opens another ended Game while a Rematch of the first one is waiting", () => {
  it("the other Game doesn't show that Rematch", async () => {
    const otherEndedGameId = crypto.randomUUID();
    const otherEndedGame = gameRecord(otherEndedGameId, [
      {
        type: "resignation",
        moveNumber: 1,
        color: "black",
        madeAt: GAME_STARTED_AT,
      },
    ]);
    const readOtherRematch = `GET /games/${otherEndedGameId}/rematch`;
    setGame(otherEndedGameId, ...otherEndedGame.moves);
    services.answer("GET /games", {
      status: 200,
      body: {
        games: [{ game: otherEndedGame, lastPlayedAt: GAME_STARTED_AT }],
      },
    });
    services.answer(readOtherRematch, { status: 200, body: {} });
    const letRematchBeRead = services.hold(readOtherRematch);
    setLatestRematch(offerFromAda);
    await openPage(endedGamePath, adaId);
    await expectText("Waiting for Grace.Hopper to answer your Rematch.");

    await button("Menu").click();
    await page.getByRole("menuitem", { name: "Your Games" }).click();
    await link("Grace.Hopper").click();

    await expectText("You resigned. Grace.Hopper won.");
    await expect
      .element(page.getByText(/to answer your Rematch/))
      .not.toBeInTheDocument();
    letRematchBeRead();
    await expect.element(button("Rematch")).toBeVisible();
  });
});

describe("After a Rematch was accepted, a Player who opens the ended Game again", () => {
  it("stays on it when they came back with the browser's Back button", async () => {
    setLatestRematch(offerFromAda);
    services.answer(acceptRematch, {
      status: 200,
      body: { ...acceptedByGrace, color: "white" },
    });
    const opened = await openPage(endedGamePath, graceId);
    await button("Accept").click();
    await expect.element(button("Resign")).toBeVisible();
    setLatestRematch(acceptedByGrace);

    opened.goBack();

    await expect.element(button("Rematch")).toBeVisible();
    expect(opened.path()).toBe(endedGamePath);
  });

  it("stays on it, and can offer another Rematch", async () => {
    setLatestRematch(acceptedByGrace);

    const opened = await openPage(endedGamePath, adaId);

    await expect.element(button("Rematch")).toBeVisible();
    expect(opened.path()).toBe(endedGamePath);
  });
});

describe("When a Game ended more than 5 minutes ago, its page", () => {
  beforeEach(() => setGameEndedMinutesAgo(6));

  it("doesn't keep checking for a Rematch when none is waiting", async () => {
    await openPage(endedGamePath, graceId);
    await expect.element(button("Rematch")).toBeVisible();

    letRematchCheckComeDue();

    expect(await countRematchChecks()).toBe(1);
  });

  it("shows a new offer when the Player returns to its tab", async () => {
    await openPage(endedGamePath, graceId);
    await expect.element(button("Rematch")).toBeVisible();

    setLatestRematch(offerFromAda);
    window.dispatchEvent(new Event("visibilitychange"));

    await expectText("Ada.Lovelace offers you a Rematch.");
  });

  it("checks for the answer once the Player offers a Rematch", async () => {
    services.answer(offerRematch, { status: 201, body: offerFromAda });
    await openPage(endedGamePath, adaId);
    await button("Rematch").click();
    await expectText("Waiting for Grace.Hopper to answer your Rematch.");

    setLatestRematch(declinedByGrace);
    letRematchCheckComeDue();

    await expectText("Grace.Hopper declined a Rematch.");
  });
});

describe("An ended Game's page, while a Rematch is waiting for an answer", () => {
  it("checks after 5 seconds, and not yet after 4", async () => {
    setLatestRematch(offerFromAda);
    await openPage(endedGamePath, adaId);
    await expectText("Waiting for Grace.Hopper to answer your Rematch.");

    vi.advanceTimersByTime(4000);
    expect(await countRematchChecks()).toBe(1);

    vi.advanceTimersByTime(1000);
    expect(await countRematchChecks()).toBe(2);
  });
});

describe("When Rematches can't be read", () => {
  it("the ended Game still shows how it ended", async () => {
    services.answer(readRematch, problem(401, "unauthenticated"));

    await openPage(endedGamePath, adaId);

    await expectText("You resigned. Grace.Hopper won.");
    await expect.element(button("Rematch")).not.toBeInTheDocument();
  });
});
