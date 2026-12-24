import "../src/styles.css";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { FakePush } from "./support/fake-push.ts";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const playerId = crypto.randomUUID();
const turnOnNotifications = "PUT /notification-subscription";
const turnOffNotifications = "DELETE /notification-subscription";
const BLOCKED =
  "Your browser is blocking notifications. Allow them for this site in its settings.";
const DONE = { status: 204, body: {} };

let services: FakeServices;
let push: FakePush;

const invitation = () =>
  page.getByText("Get a notification when it's your turn.");
const turnOnButton = () =>
  page.getByRole("button", { name: "Turn on notifications" });

const notificationSwitch = () =>
  page.getByRole("switch", { name: "Notify me in this browser" });

/** A switch's input is hidden behind what a Player sees and chooses. */
const flipSwitch = () => page.getByText("Notify me in this browser").click();

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

async function expectNoInvitation(): Promise<void> {
  await expectText("You have no Games yet.");
  await expect.element(turnOnButton()).not.toBeInTheDocument();
}

beforeEach(async () => {
  services = new FakeServices();
  services.answer(`GET /players/${playerId}`, {
    status: 200,
    body: { playerId, playerName: "Grace.Hopper" },
  });
  services.answer(turnOnNotifications, DONE);
  services.answer(turnOffNotifications, DONE);
  push = new FakePush();
  await useComputerScreen();
});

describe("the invitation on Your Games", () => {
  test("turns Notifications on", async () => {
    await openPage("/games", playerId);

    await turnOnButton().click();

    await expect.element(turnOnButton()).not.toBeInTheDocument();
    expect(push.register).toHaveBeenCalledWith("/notifications-worker.js");
    expect(push.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: "test-key",
    });
    const { endpoint } = push.subscription ?? {};
    expect(services.received(turnOnNotifications)[0].body).toMatchObject({
      endpoint,
    });
  });

  test("does not come back once dismissed", async () => {
    await openPage("/games", playerId);

    await page.getByRole("button", { name: "Not now" }).click();

    await expectNoInvitation();
    await page.getByRole("link", { name: "Profile" }).click();
    await page.getByRole("link", { name: "Your Games" }).click();
    await expectNoInvitation();
  });

  test("says what to do when the browser blocks Notifications", async () => {
    push.answerToPrompt = "denied";
    await openPage("/games", playerId);

    await turnOnButton().click();

    await expectText(BLOCKED);
    expect(services.received(turnOnNotifications)).toEqual([]);
  });

  test("stays when a Player closes the browser's question unanswered", async () => {
    push.answerToPrompt = "default";
    await openPage("/games", playerId);

    await turnOnButton().click();

    await expect.element(turnOnButton()).toBeEnabled();
    expect(push.subscribe).not.toHaveBeenCalled();
  });

  test("can be tried again when Gameplay does not answer", async () => {
    services.answer(turnOnNotifications, problem(401, "unauthenticated"));
    await openPage("/games", playerId);

    await turnOnButton().click();

    await expectText("That didn't work. Try again.");
    expect(push.subscription).toBeNull();

    services.answer(turnOnNotifications, DONE);
    await turnOnButton().click();
    await expect.element(turnOnButton()).not.toBeInTheDocument();
  });

  test("is not shown when Notifications are on", async () => {
    push.turnOn();

    await openPage("/games", playerId);

    await expectNoInvitation();
  });

  test("is not shown when the browser already blocks Notifications", async () => {
    push.permission = "denied";

    await openPage("/games", playerId);

    await expectNoInvitation();
  });

  test("is not shown when the browser cannot show Notifications", async () => {
    vi.stubGlobal("PushManager", undefined);

    await openPage("/games", playerId);

    await expectNoInvitation();
  });

  test("fits on a phone", async () => {
    await usePhoneScreen();
    await openPage("/games", playerId);
    await expect.element(invitation()).toBeVisible();

    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});

test("Your Games saves the browser's address again when Notifications are on", async () => {
  const { endpoint } = push.turnOn();

  await openPage("/games", playerId);

  await expect
    .poll(() => services.received(turnOnNotifications))
    .toMatchObject([{ body: { endpoint } }]);
});

describe("the switch on Profile", () => {
  test("turns Notifications on", async () => {
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).not.toBeChecked();

    await flipSwitch();

    await expect.element(notificationSwitch()).toBeChecked();
    expect(services.received(turnOnNotifications)).toHaveLength(1);
  });

  test("turns Notifications off", async () => {
    const { endpoint } = push.turnOn();
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).toBeChecked();

    await flipSwitch();

    await expect.element(notificationSwitch()).not.toBeChecked();
    expect(push.subscription).toBeNull();
    expect(services.received(turnOffNotifications)[0].query).toBe(
      `?${new URLSearchParams({ endpoint })}`,
    );
  });

  test("turns Notifications off even if Gameplay does not answer", async () => {
    services.answer(turnOffNotifications, problem(401, "unauthenticated"));
    push.turnOn();
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).toBeChecked();

    await flipSwitch();

    await expect.element(notificationSwitch()).not.toBeChecked();
    expect(push.subscription).toBeNull();
  });

  test("stays off when the browser blocks Notifications", async () => {
    push.answerToPrompt = "denied";
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).toBeInTheDocument();

    await flipSwitch();

    await expectText(BLOCKED);
    await expect.element(notificationSwitch()).not.toBeChecked();
  });

  test("gives way to a message when the browser cannot show Notifications", async () => {
    vi.stubGlobal("PushManager", undefined);

    await openPage("/profile", playerId);

    await expectText("This browser can't show notifications.");
    await expect.element(notificationSwitch()).not.toBeInTheDocument();
  });
});

describe("signing out", () => {
  const signOutButton = () => page.getByRole("button", { name: "Sign out" });

  test("turns this browser's Notifications off first", async () => {
    push.turnOn();
    const app = await openPage("/profile", playerId);

    await signOutButton().click();

    await expect.poll(() => app.signOut).toHaveBeenCalled();
    expect(push.subscription).toBeNull();
    expect(services.received(turnOffNotifications)).toHaveLength(1);
  });

  test("still happens when Gameplay does not answer", async () => {
    push.turnOn();
    services.hold(turnOffNotifications);
    const app = await openPage("/profile", playerId);

    await signOutButton().click();

    await expect.poll(() => app.signOut, { timeout: 5000 }).toHaveBeenCalled();
    expect(push.subscription).toBeNull();
  });

  test("still happens when Gameplay refuses", async () => {
    push.turnOn();
    services.answer(turnOffNotifications, problem(401, "unauthenticated"));
    const app = await openPage("/profile", playerId);

    await signOutButton().click();

    await expect.poll(() => app.signOut).toHaveBeenCalled();
  });
});
