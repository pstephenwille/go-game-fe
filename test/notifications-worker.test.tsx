import { beforeEach, expect, test, vi } from "vitest";
import { assertNotification } from "./support/contracts.ts";

interface Tab {
  url: string;
  visibilityState: "visible" | "hidden";
  focused: boolean;
  focus(): Promise<void>;
}

type Handler = (event: object) => void;

const gameId = crypto.randomUUID();
const gamePath = `/games/${gameId}`;
const yourTurn = { type: "Notification", gameId, reason: "your-turn" };
const gameEnded = { type: "Notification", gameId, reason: "game-ended" };

let tabs: Tab[];
let handlers: Map<string, Handler>;
const showNotification = vi.fn();
const openWindow = vi.fn();

/** Runs the script here, because the test browser delivers no Notifications. */
async function startWorker(): Promise<void> {
  const script = await (await fetch("/notifications-worker.js")).text();
  const scope = {
    location,
    registration: { showNotification },
    clients: { matchAll: async () => tabs, openWindow },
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

function addTab(
  path: string,
  visibilityState: Tab["visibilityState"] = "visible",
  focused = false,
) {
  const tab = {
    url: new URL(path, location.href).href,
    visibilityState,
    focused,
    focus: vi.fn(async () => undefined),
  };
  tabs.push(tab);
  return tab;
}

async function choose(): Promise<{ close: () => void }> {
  await receive(yourTurn);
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

test.each([
  ["It's your turn", yourTurn],
  ["Your Game has ended", gameEnded],
])("%s is shown", async (message, notification) => {
  await receive(notification);

  expect(showNotification).toHaveBeenCalledExactlyOnceWith(
    message,
    expect.anything(),
  );
});

test("a Notification replaces, and sounds again after, one from the same Game", async () => {
  await receive(yourTurn);

  expect(showNotification).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ tag: gameId, renotify: true }),
  );
});

test("nothing is shown while the Player has the Game in view", async () => {
  addTab(gamePath, "visible", true);

  await receive(yourTurn);

  expect(showNotification).not.toHaveBeenCalled();
});

test.each([
  ["the Game is in a hidden tab", gamePath, "hidden", false],
  ["another page is in view", "/", "visible", true],
  [
    "the Game is visible but another window has focus",
    gamePath,
    "visible",
    false,
  ],
] as const)(
  "a Notification is shown while %s",
  async (_case, path, visibility, focused) => {
    addTab(path, visibility, focused);

    await receive(yourTurn);

    expect(showNotification).toHaveBeenCalledOnce();
  },
);

test("choosing a Notification opens its Game", async () => {
  const { close } = await choose();

  expect(close).toHaveBeenCalled();
  expect(openWindow).toHaveBeenCalledExactlyOnceWith(gamePath);
});

test("choosing a Notification goes to the tab its Game is already in", async () => {
  addTab("/");
  const tab = addTab(gamePath, "hidden");

  await choose();

  expect(tab.focus).toHaveBeenCalled();
  expect(openWindow).not.toHaveBeenCalled();
});
