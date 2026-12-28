import "../src/styles.css";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";
import { FakePush } from "./support/fake-push.ts";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage, player, VISITOR } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";
import { skipWaits, stopSkippingWaits } from "./support/waits.ts";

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
  await expectText("You have no Games in progress.");
  await expect.element(turnOnButton()).not.toBeInTheDocument();
}

async function signOut(app: Awaited<ReturnType<typeof openPage>>) {
  app.signOut.mockClear();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.poll(() => app.signOut).toHaveBeenCalled();
  await app.become(VISITOR);
}

/** With waits skipped, another try would follow within a few redraws. */
async function letAnotherTryHappen(): Promise<void> {
  for (let redraw = 0; redraw < 20; redraw += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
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

test("Your Games doesn't keep trying when Gameplay refuses to save the browser's address again", async () => {
  onTestFinished(stopSkippingWaits);
  push.turnOn();
  services.answer(turnOnNotifications, problem(401, "unauthenticated"));
  skipWaits();

  await openPage("/games", playerId);
  await expect
    .poll(() => services.received(turnOnNotifications).length)
    .toBeGreaterThan(0);
  await letAnotherTryHappen();

  expect(services.received(turnOnNotifications)).toHaveLength(1);
});

describe("the switch on Profile", () => {
  test("can't be used until the browser has said whether Notifications are on", async () => {
    const letBrowserAnswer = push.holdAnswer();
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).toBeDisabled();

    letBrowserAnswer();

    await expect.element(notificationSwitch()).toBeEnabled();
  });

  test("can't be used again while it turns Notifications on", async () => {
    const letGameplayAnswer = services.hold(turnOnNotifications);
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).toBeEnabled();

    await flipSwitch();
    await expect.element(notificationSwitch()).toBeDisabled();
    letGameplayAnswer();

    await expect.element(notificationSwitch()).toBeEnabled();
    await expect.element(notificationSwitch()).toBeChecked();
  });

  test("can't be used again while it turns Notifications off", async () => {
    push.turnOn();
    const letGameplayAnswer = services.hold(turnOffNotifications);
    await openPage("/profile", playerId);
    await expect.element(notificationSwitch()).toBeChecked();

    await flipSwitch();
    await expect.element(notificationSwitch()).toBeDisabled();
    letGameplayAnswer();

    await expect.element(notificationSwitch()).toBeEnabled();
    await expect.element(notificationSwitch()).not.toBeChecked();
  });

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

describe("signing back in, after signing out with Notifications on", () => {
  const anotherPlayerId = crypto.randomUUID();
  const signOutButton = () => page.getByRole("button", { name: "Sign out" });

  async function signOutWithNotificationsOn() {
    push.turnOn();
    const app = await openPage("/profile", playerId);
    await signOutButton().click();
    await expect.poll(() => app.signOut).toHaveBeenCalled();
    await app.become(VISITOR);
    expect(push.subscription).toBeNull();
    return app;
  }

  test("turns the Player's Notifications back on, without asking again", async () => {
    const app = await signOutWithNotificationsOn();

    await app.become(player(playerId));

    await expect.poll(() => push.subscription).not.toBeNull();
    const { endpoint } = push.subscription ?? {};
    await expect
      .poll(() => services.received(turnOnNotifications))
      .toMatchObject([{ body: { endpoint } }]);
    expect(push.requestPermission).not.toHaveBeenCalled();
  });

  test("turns them back on only once, not again at the Player's next visit", async () => {
    const app = await signOutWithNotificationsOn();
    await app.become(player(playerId));
    await expect
      .poll(() => services.received(turnOnNotifications))
      .toHaveLength(1);
    await expect.poll(() => push.subscription).not.toBeNull();

    await app.become(VISITOR);
    await app.become(player(playerId));
    await page.getByRole("link", { name: "Profile" }).click();
    await expect.element(notificationSwitch()).toBeChecked();

    expect(services.received(turnOnNotifications)).toHaveLength(1);
  });

  test("shows the switch on Profile as on", async () => {
    const app = await signOutWithNotificationsOn();

    await app.become(player(playerId));
    await page.getByRole("link", { name: "Profile" }).click();

    await expect.element(notificationSwitch()).toBeChecked();
  });

  test("never shows the invitation on Your Games while they are being turned back on", async () => {
    const app = await signOutWithNotificationsOn();
    const letGameplayAnswer = services.hold(turnOnNotifications);

    await app.become(player(playerId));
    await page.getByRole("link", { name: "Your Games" }).click();

    await expectNoInvitation();
    letGameplayAnswer();
    await expectNoInvitation();
  });

  test("never shows the invitation on Your Games while the browser is still turning them back on", async () => {
    const app = await signOutWithNotificationsOn();
    const letBrowserTurnOn = push.holdSubscribing();

    await app.become(player(playerId));
    await page.getByRole("link", { name: "Your Games" }).click();

    await expectNoInvitation();
    letBrowserTurnOn();
    await expect.poll(() => push.subscription).not.toBeNull();
    await expectNoInvitation();
  });

  test("leaves Notifications off when Gameplay refuses, and the switch on Profile can still be used", async () => {
    const app = await signOutWithNotificationsOn();
    services.answer(turnOnNotifications, problem(401, "unauthenticated"));

    await app.become(player(playerId));
    await page.getByRole("link", { name: "Profile" }).click();

    await expect.element(notificationSwitch()).toBeEnabled();
    await expect.element(notificationSwitch()).not.toBeChecked();
  });

  test("leaves Notifications off for a different Player", async () => {
    services.answer(`GET /players/${anotherPlayerId}`, {
      status: 200,
      body: { playerId: anotherPlayerId, playerName: "Ada.Lovelace" },
    });
    const app = await signOutWithNotificationsOn();

    await app.become(player(anotherPlayerId));
    await page.getByRole("link", { name: "Profile" }).click();

    await expect.element(notificationSwitch()).toBeEnabled();
    await expect.element(notificationSwitch()).not.toBeChecked();
    expect(push.subscription).toBeNull();
  });

  test("leaves Notifications off when the browser no longer allows them", async () => {
    const app = await signOutWithNotificationsOn();
    push.permission = "denied";

    await app.become(player(playerId));
    await page.getByRole("link", { name: "Profile" }).click();

    await expect.element(notificationSwitch()).toBeEnabled();
    await expect.element(notificationSwitch()).not.toBeChecked();
    expect(push.subscribe).not.toHaveBeenCalled();
  });

  test("tries again on the next visit when Gameplay does not answer", async () => {
    const app = await signOutWithNotificationsOn();
    services.answer(turnOnNotifications, problem(401, "unauthenticated"));
    await app.become(player(playerId));
    await expect
      .poll(() => services.received(turnOnNotifications))
      .toHaveLength(1);
    await expect.poll(() => push.subscription).toBeNull();

    services.answer(turnOnNotifications, DONE);
    await app.become(VISITOR);
    await app.become(player(playerId));

    await expect.poll(() => push.subscription).not.toBeNull();
  });
});

test("Notifications stay off after a Player switched them off, even if turning them back on had failed earlier", async () => {
  push.turnOn();
  services.answer(turnOnNotifications, problem(401, "unauthenticated"));
  const app = await openPage("/profile", playerId);
  await signOut(app);
  await app.become(player(playerId));
  await page.getByRole("link", { name: "Profile" }).click();
  await expect.element(notificationSwitch()).toBeEnabled();
  services.answer(turnOnNotifications, DONE);
  await flipSwitch();
  await expect.element(notificationSwitch()).toBeChecked();
  await flipSwitch();
  await expect.element(notificationSwitch()).not.toBeChecked();

  await signOut(app);
  await app.become(player(playerId));
  await page.getByRole("link", { name: "Profile" }).click();

  await expect.element(notificationSwitch()).toBeEnabled();
  await expect.element(notificationSwitch()).not.toBeChecked();
  expect(push.subscription).toBeNull();
});

test("Notifications that a Player switched off stay off after signing out and back in", async () => {
  push.turnOn();
  const app = await openPage("/profile", playerId);
  await expect.element(notificationSwitch()).toBeChecked();
  await flipSwitch();
  await expect.element(notificationSwitch()).not.toBeChecked();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect.poll(() => app.signOut).toHaveBeenCalled();
  await app.become(VISITOR);

  await app.become(player(playerId));
  await page.getByRole("link", { name: "Profile" }).click();

  await expect.element(notificationSwitch()).toBeEnabled();
  await expect.element(notificationSwitch()).not.toBeChecked();
  expect(push.subscription).toBeNull();
});
