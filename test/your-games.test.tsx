import "../src/styles.css";
import { beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const playerId = crypto.randomUUID();
const adaId = crypto.randomUUID();
const friendId = crypto.randomUUID();
const readGames = "GET /games";
const DATE = "2026-12-11T12:00:00.000Z";
const DAY_BEFORE = "2026-12-10T12:00:00.000Z";

const blackPass = {
  type: "pass",
  moveNumber: 1,
  color: "black",
  madeAt: DAY_BEFORE,
};
const whitePass = {
  type: "pass",
  moveNumber: 2,
  color: "white",
  madeAt: DAY_BEFORE,
};
const noDeadStones = {
  type: "dead-stone-proposal",
  moveNumber: 3,
  color: "black",
  candidates: [],
  madeAt: DAY_BEFORE,
};
const whiteAccepts = {
  type: "acceptance",
  moveNumber: 4,
  color: "white",
  madeAt: DAY_BEFORE,
};
const blackResignation = {
  type: "resignation",
  moveNumber: 1,
  color: "black",
  madeAt: DAY_BEFORE,
};

let services: FakeServices;

const NO_GAMES_IN_PROGRESS = "You have no Games in progress.";
const NO_GAME_HISTORY = "None of your Games has ended yet.";

const gamesInProgress = () =>
  page.getByRole("list", { name: "Games in progress" }).getByRole("listitem");
const gameHistory = () =>
  page.getByRole("list", { name: "Game History" }).getByRole("listitem");
const challengeButton = () =>
  page.getByRole("button", { name: "Challenge a friend" });
const invitation = () =>
  page.getByText(/^Your friends see you as "Your friend"\./);

interface GameOptions {
  opponentId?: string;
  isBlack?: boolean;
  moves?: object[];
  lastPlayedAt?: string;
  boardSize?: number;
}

function listed({
  opponentId = adaId,
  isBlack = true,
  moves = [],
  lastPlayedAt = DATE,
  boardSize = 9,
}: GameOptions = {}) {
  const [blackPlayerId, whitePlayerId] = isBlack
    ? [playerId, opponentId]
    : [opponentId, playerId];
  const gameId = crypto.randomUUID();
  return {
    game: {
      gameId,
      blackPlayerId,
      whitePlayerId,
      boardSize,
      startedAt: DAY_BEFORE,
      moves,
    },
    lastPlayedAt,
  };
}

function setGames(...listedGames: ReturnType<typeof listed>[]): void {
  services.answer(readGames, { status: 200, body: { games: listedGames } });
}

function setPlayer(id: string, playerName?: string): void {
  services.answer(`GET /players/${id}`, {
    status: 200,
    body: { playerId: id, playerName },
  });
}

async function expectListed(
  list: typeof gameHistory,
  ...texts: string[]
): Promise<void> {
  await expect
    .poll(() =>
      list()
        .elements()
        .map((game) => game.textContent),
    )
    .toEqual(texts.map((text) => expect.stringContaining(text)));
}

beforeEach(async () => {
  services = new FakeServices();
  setPlayer(playerId, "Grace.Hopper");
  setPlayer(adaId, "Ada.Lovelace");
  setPlayer(friendId);
  await useComputerScreen();
});

test("a Game shows its Opponent, the Player's Color, the turn and the date", async () => {
  setGames(listed());

  await openPage("/games", playerId);

  const game = gamesInProgress().first();
  await expect.element(game.getByText("Ada.Lovelace")).toBeVisible();
  await expect.element(game.getByText("9×9 · You play Black")).toBeVisible();
  await expect.element(game.getByText("It's your turn.")).toBeVisible();
  await expect
    .element(game.getByText("Last played Dec 11, 2026"))
    .toBeVisible();
});

test("a Game shows its Board Size", async () => {
  setGames(listed({ boardSize: 13 }));

  await openPage("/games", playerId);

  await expect
    .element(gamesInProgress().first().getByText("13×13 · You play Black"))
    .toBeVisible();
});

test("a Game against a friend without a name says so", async () => {
  setGames(listed({ opponentId: friendId, isBlack: false }));

  await openPage("/games", playerId);

  const game = gamesInProgress().first();
  await expect
    .element(game.getByText("Your friend", { exact: true }))
    .toBeVisible();
  await expect.element(game.getByText("9×9 · You play White")).toBeVisible();
  await expect
    .element(game.getByText("It's your friend's turn."))
    .toBeVisible();
});

test("choosing a Game opens it", async () => {
  const { game, lastPlayedAt } = listed();
  setGames({ game, lastPlayedAt });
  services.answer(`GET /games/${game.gameId}`, { status: 200, body: game });
  const app = await openPage("/games", playerId);

  await gamesInProgress().first().getByRole("link").click();

  await expect.poll(() => app.path()).toBe(`/games/${game.gameId}`);
  await expect
    .element(page.getByText("You play Black against Ada.Lovelace."))
    .toBeVisible();
});

test("a Player whose Games don't load is told so, and can challenge a friend", async () => {
  services.answer(readGames, problem(401, "unauthenticated"));

  await openPage("/games", playerId);

  await expect
    .element(page.getByText("Your Games didn't load. Reload the page."))
    .toBeVisible();
  await expect.element(challengeButton()).toBeVisible();
});

test("returning to the tab shows the Opponent's Move", async () => {
  const { game, lastPlayedAt } = listed({ isBlack: false });
  setGames({ game, lastPlayedAt });
  await openPage("/games", playerId);
  await expectListed(gamesInProgress, "It's Ada.Lovelace's turn.");

  setGames({ game: { ...game, moves: [blackPass] }, lastPlayedAt });
  window.dispatchEvent(new Event("visibilitychange"));

  await expectListed(gamesInProgress, "Ada.Lovelace passed. It's your turn.");
});

test("a Player without a name is invited to choose one", async () => {
  setPlayer(playerId);
  const app = await openPage("/games", playerId);
  await expect.element(invitation()).toBeVisible();

  await page.getByRole("link", { name: "Choose a name" }).click();

  await expect.poll(() => app.path()).toBe("/profile");
});

test("a Player with a name is not invited to choose one", async () => {
  const letNameArrive = services.hold(`GET /players/${playerId}`);
  setGames(listed());
  await openPage("/games", playerId);
  await expectListed(gamesInProgress, "It's your turn.");
  expect(invitation().query()).toBeNull();

  letNameArrive();
  await page.getByRole("link", { name: "Profile" }).click();
  await expect.element(page.getByLabelText("Player Name")).toBeVisible();
  await page.getByRole("link", { name: "Your Games" }).click();

  await expectListed(gamesInProgress, "It's your turn.");
  expect(invitation().query()).toBeNull();
});

describe("on a phone", () => {
  beforeEach(usePhoneScreen);

  test("a list with the longest name fits", async () => {
    const longestName = "a".repeat(30);
    setPlayer(playerId);
    setPlayer(adaId, longestName);
    setGames(listed({ isBlack: false, moves: [blackResignation] }));
    await openPage("/games", playerId);
    await expectListed(gameHistory, `${longestName} resigned. You won!`);
    await expect.element(invitation()).toBeVisible();

    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});

describe("Your Games lists Games in progress and Game History apart", () => {
  test("a Game in progress is listed only under Games in progress", async () => {
    setGames(listed());

    await openPage("/games", playerId);

    await expectListed(gamesInProgress, "It's your turn.");
    await expect
      .element(
        page
          .getByRole("region", { name: "Game History" })
          .getByText(NO_GAME_HISTORY),
      )
      .toBeVisible();
  });

  test("a Game that has ended is listed only under Game History", async () => {
    setGames(listed({ moves: [blackResignation] }));

    await openPage("/games", playerId);

    await expectListed(gameHistory, "You resigned. Ada.Lovelace won.");
    await expect
      .element(
        page
          .getByRole("region", { name: "Games in progress" })
          .getByText(NO_GAMES_IN_PROGRESS),
      )
      .toBeVisible();
  });

  test("a Player who has never played is told that both lists are empty, and can challenge a friend", async () => {
    setGames();

    await openPage("/games", playerId);

    await expect.element(page.getByText(NO_GAMES_IN_PROGRESS)).toBeVisible();
    await expect.element(page.getByText(NO_GAME_HISTORY)).toBeVisible();
    await expect.element(challengeButton()).toBeVisible();
  });

  test("Games in progress come above Game History", async () => {
    setGames(listed({ moves: [blackResignation] }), listed());

    await openPage("/games", playerId);

    const headings = page.getByRole("heading", { level: 2 });
    await expect
      .poll(() => headings.elements().map((heading) => heading.textContent))
      .toEqual(["Pending Challenges", "Games in progress", "Game History"]);
  });
});

describe("Games in progress on Your Games", () => {
  test("list the Player's Turns first, then their Opponents'", async () => {
    setGames(listed({ isBlack: false }), listed({ lastPlayedAt: DAY_BEFORE }));

    await openPage("/games", playerId);

    await expectListed(
      gamesInProgress,
      "It's your turn.",
      "It's Ada.Lovelace's turn.",
    );
  });

  test("list the most recently played first when it's the Player's Turn in each", async () => {
    setGames(
      listed({ lastPlayedAt: "2026-12-09T12:00:00.000Z" }),
      listed({ lastPlayedAt: DATE }),
      listed({ lastPlayedAt: DAY_BEFORE }),
    );

    await openPage("/games", playerId);

    await expectListed(
      gamesInProgress,
      "Dec 11, 2026",
      "Dec 10, 2026",
      "Dec 9, 2026",
    );
  });
});

describe("Game History on Your Games", () => {
  test("shows who won each Game, by Score or by Resignation", async () => {
    setGames(
      listed({ moves: [blackPass, whitePass, noDeadStones, whiteAccepts] }),
      listed({
        isBlack: false,
        moves: [blackResignation],
        lastPlayedAt: DAY_BEFORE,
      }),
    );

    await openPage("/games", playerId);

    await expectListed(
      gameHistory,
      "Ada.Lovelace won by 7.5 points.",
      "Ada.Lovelace resigned. You won!",
    );
  });

  test("lists the most recently played Game first", async () => {
    const moves = [blackResignation];
    setGames(
      listed({ moves, lastPlayedAt: DAY_BEFORE }),
      listed({ moves, lastPlayedAt: DATE }),
    );

    await openPage("/games", playerId);

    await expectListed(gameHistory, "Dec 11, 2026", "Dec 10, 2026");
  });

  test("opens an ended Game when the Player chooses it", async () => {
    const { game, lastPlayedAt } = listed({ moves: [blackResignation] });
    setGames({ game, lastPlayedAt });
    services.answer(`GET /games/${game.gameId}`, { status: 200, body: game });
    const app = await openPage("/games", playerId);

    await gameHistory().first().getByRole("link").click();

    await expect.poll(() => app.path()).toBe(`/games/${game.gameId}`);
  });
});

test("while the Games are still loading, the page says so, and not that they didn't load", async () => {
  const letThemLoad = services.hold("GET /games");
  await openPage("/games", playerId);

  await expect.element(page.getByText("Loading…")).toBeVisible();
  await expect.element(page.getByText(/didn't load/)).not.toBeInTheDocument();
  letThemLoad();

  await expect.element(page.getByText("Loading…")).not.toBeInTheDocument();
});
