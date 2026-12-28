import { beforeEach, describe, expect, test, vi } from "vitest";
import { assertNotification } from "./support/contracts.ts";

interface Tab {
  url: string;
  focus(): Promise<void>;
}

type Handler = (event: object) => void;

const gameId = crypto.randomUUID();
const gamePath = `/games/${gameId}`;
const yourTurn = { type: "Notification", gameId, reason: "your-turn" };
const gameEnded = { type: "Notification", gameId, reason: "game-ended" };
const rematchOffered = {
  type: "Notification",
  gameId,
  reason: "rematch-offered",
};
const newGameId = crypto.randomUUID();
const rematchAccepted = {
  type: "Notification",
  gameId,
  reason: "rematch-accepted",
  newGameId,
};
const rematchDeclined = {
  type: "Notification",
  gameId,
  reason: "rematch-declined",
};

let tabs: Tab[];
let handlers: Map<string, Handler>;
const showNotification = vi.fn();
const openWindow = vi.fn();

/** A browser leaves out tabs that were open before this script started, unless asked for them. */
async function matchAll({ type = "", includeUncontrolled = false } = {}) {
  return type === "window" && includeUncontrolled ? tabs : [];
}

/** Runs the script here, because the test browser delivers no Notifications. */
async function startWorker(): Promise<void> {
  const script = await (await fetch("/notifications-worker.js")).text();
  const scope = {
    location,
    registration: { showNotification },
    clients: { matchAll, openWindow },
    addEventListener: (type: string, handler: Handler) =>
      handlers.set(type, handler),
  };
  new Function("self", script)(scope);
}

async function dispatch(type: string, event: object): Promise<void> {
  let work: Promise<unknown> = Promise.resolve();
  handlers.get(type)?.({
    ...event,
    waitUntil: (promise: Promise<unknown>) => {
      work = promise;
    },
  });
  await work;
}

function receive(notification: object): Promise<void> {
  assertNotification(notification);
  return dispatch("push", { data: { json: () => notification } });
}

function addTab(path: string) {
  const tab = {
    url: new URL(path, location.href).href,
    focus: vi.fn(async () => undefined),
  };
  tabs.push(tab);
  return tab;
}

async function choose(received: object): Promise<{ close: () => void }> {
  await receive(received);
  const [, { data }] = showNotification.mock.lastCall ?? [];
  const notification = { data, close: vi.fn() };
  await dispatch("notificationclick", { notification });
  return notification;
}

beforeEach(async () => {
  tabs = [];
  handlers = new Map();
  showNotification.mockReset();
  openWindow.mockReset();
  await startWorker();
});

describe("When the Opponent has a Player Name, a Notification names them", () => {
  test.each([
    ["It's your turn against Ana.Torres", yourTurn],
    ["Your Game against Ana.Torres has ended", gameEnded],
    ["Ana.Torres offers you a Rematch", rematchOffered],
    ["Ana.Torres accepted your Rematch", rematchAccepted],
    ["Ana.Torres declined your Rematch", rematchDeclined],
  ])('it says "%s"', async (message, notification) => {
    await receive({ ...notification, opponentPlayerName: "Ana.Torres" });

    expect(showNotification).toHaveBeenCalledExactlyOnceWith(
      message,
      expect.anything(),
    );
  });
});

describe("When the Opponent's Player Name isn't known", () => {
  test.each([
    ["It's your turn", yourTurn],
    ["Your Game has ended", gameEnded],
    ["Your friend offers you a Rematch", rematchOffered],
    ["Your friend accepted your Rematch", rematchAccepted],
    ["Your friend declined your Rematch", rematchDeclined],
  ])('a Notification says "%s"', async (message, notification) => {
    await receive(notification);

    expect(showNotification).toHaveBeenCalledExactlyOnceWith(
      message,
      expect.anything(),
    );
  });
});

test("a Notification replaces, and sounds again after, one from the same Game", async () => {
  await receive(yourTurn);

  expect(showNotification).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ tag: gameId, renotify: true }),
  );
});

test("a Notification is shown while the Player has the Game in view", async () => {
  addTab(gamePath);

  await receive(yourTurn);

  expect(showNotification).toHaveBeenCalledOnce();
});

test("choosing a Notification opens its Game", async () => {
  const { close } = await choose(yourTurn);

  expect(close).toHaveBeenCalled();
  expect(openWindow).toHaveBeenCalledExactlyOnceWith(gamePath);
});

test("choosing a Notification goes to the tab its Game is already in, even one opened before Notifications were turned on", async () => {
  addTab("/");
  const tab = addTab(gamePath);

  await choose(yourTurn);

  expect(tab.focus).toHaveBeenCalled();
  expect(openWindow).not.toHaveBeenCalled();
});

describe("After a Game ends, a Notification about a Rematch", () => {
  test.each([
    ["offered", rematchOffered],
    ["accepted", rematchAccepted],
    ["declined", rematchDeclined],
  ])(
    "replaces one from the ended Game when it was %s",
    async (_answer, notification) => {
      await receive(notification);

      expect(showNotification).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ tag: gameId, renotify: true }),
      );
    },
  );

  test.each([
    ["offered", rematchOffered],
    ["declined", rematchDeclined],
  ])(
    "opens the ended Game when the Player chooses it, if the Rematch was %s",
    async (_answer, notification) => {
      await choose(notification);

      expect(openWindow).toHaveBeenCalledExactlyOnceWith(gamePath);
    },
  );

  test("opens the new Game when the Player chooses it, if the Rematch was accepted", async () => {
    await choose(rematchAccepted);

    expect(openWindow).toHaveBeenCalledExactlyOnceWith(`/games/${newGameId}`);
  });
});

test("choosing a Notification shown before the site was updated opens its Game", async () => {
  const notification = { data: { gameId }, close: vi.fn() };

  await dispatch("notificationclick", { notification });

  expect(openWindow).toHaveBeenCalledExactlyOnceWith(gamePath);
});
