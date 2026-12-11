import "../src/styles.css";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { FakePush } from "./support/fake-push.ts";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const playerId = crypto.randomUUID();
const turnOnAlerts = "PUT /alert-subscription";
const turnOffAlerts = "DELETE /alert-subscription";
const BLOCKED =
  "Your browser is blocking alerts. Allow them for this site in its settings.";
const DONE = { status: 204, body: {} };

let services: FakeServices;
let push: FakePush;

const invitation = () => page.getByText("Get an alert when it's your turn.");
const turnOnButton = () => page.getByRole("button", { name: "Turn on alerts" });

const alertSwitch = () =>
  page.getByRole("switch", { name: "Alert me in this browser" });

/** A switch's input is hidden behind what a Player sees and chooses. */
const flipSwitch = () => page.getByText("Alert me in this browser").click();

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
  services.answer(turnOnAlerts, DONE);
  services.answer(turnOffAlerts, DONE);
  push = new FakePush();
  await useComputerScreen();
});

describe("the invitation on Your Games", () => {
  test("turns Alerts on", async () => {
    await openPage("/", playerId);

    await turnOnButton().click();

    await expect.element(turnOnButton()).not.toBeInTheDocument();
    expect(push.register).toHaveBeenCalledWith("/alerts-worker.js");
    expect(push.subscribe).toHaveBeenCalledWith({
      userVisibleOnly: true,
      applicationServerKey: "test-key",
    });
    const { endpoint } = push.subscription ?? {};
    expect(services.received(turnOnAlerts)[0].body).toMatchObject({ endpoint });
  });

  test("does not come back once dismissed", async () => {
    await openPage("/", playerId);

    await page.getByRole("button", { name: "Not now" }).click();

    await expectNoInvitation();
    await page.getByRole("link", { name: "Profile" }).click();
    await page.getByRole("link", { name: "Your Games" }).click();
    await expectNoInvitation();
  });

  test("says what to do when the browser blocks Alerts", async () => {
    push.answerToPrompt = "denied";
    await openPage("/", playerId);

    await turnOnButton().click();

    await expectText(BLOCKED);
    expect(services.received(turnOnAlerts)).toEqual([]);
  });

  test("stays when a Player closes the browser's question unanswered", async () => {
    push.answerToPrompt = "default";
    await openPage("/", playerId);

    await turnOnButton().click();

    await expect.element(turnOnButton()).toBeEnabled();
    expect(push.subscribe).not.toHaveBeenCalled();
  });

  test("can be tried again when Gameplay does not answer", async () => {
    services.answer(turnOnAlerts, problem(401, "unauthenticated"));
    await openPage("/", playerId);

    await turnOnButton().click();

    await expectText("That didn't work. Try again.");
    expect(push.subscription).toBeNull();

    services.answer(turnOnAlerts, DONE);
    await turnOnButton().click();
    await expect.element(turnOnButton()).not.toBeInTheDocument();
  });

  test("is not shown when Alerts are on", async () => {
    push.turnOn();

    await openPage("/", playerId);

    await expectNoInvitation();
  });

  test("is not shown when the browser already blocks Alerts", async () => {
    push.permission = "denied";

    await openPage("/", playerId);

    await expectNoInvitation();
  });

  test("is not shown when the browser cannot show Alerts", async () => {
    vi.stubGlobal("PushManager", undefined);

    await openPage("/", playerId);

    await expectNoInvitation();
  });

  test("fits on a phone", async () => {
    await usePhoneScreen();
    await openPage("/", playerId);
    await expect.element(invitation()).toBeVisible();

    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});

test("Your Games saves the browser's address again when Alerts are on", async () => {
  const { endpoint } = push.turnOn();

  await openPage("/", playerId);

  await expect
    .poll(() => services.received(turnOnAlerts))
    .toMatchObject([{ body: { endpoint } }]);
});

describe("the switch on Profile", () => {
  test("turns Alerts on", async () => {
    await openPage("/profile", playerId);
    await expect.element(alertSwitch()).not.toBeChecked();

    await flipSwitch();

    await expect.element(alertSwitch()).toBeChecked();
    expect(services.received(turnOnAlerts)).toHaveLength(1);
  });

  test("turns Alerts off", async () => {
    const { endpoint } = push.turnOn();
    await openPage("/profile", playerId);
    await expect.element(alertSwitch()).toBeChecked();

    await flipSwitch();

    await expect.element(alertSwitch()).not.toBeChecked();
    expect(push.subscription).toBeNull();
    expect(services.received(turnOffAlerts)[0].query).toBe(
      `?${new URLSearchParams({ endpoint })}`,
    );
  });

  test("turns Alerts off even if Gameplay does not answer", async () => {
    services.answer(turnOffAlerts, problem(401, "unauthenticated"));
    push.turnOn();
    await openPage("/profile", playerId);
    await expect.element(alertSwitch()).toBeChecked();

    await flipSwitch();

    await expect.element(alertSwitch()).not.toBeChecked();
    expect(push.subscription).toBeNull();
  });

  test("stays off when the browser blocks Alerts", async () => {
    push.answerToPrompt = "denied";
    await openPage("/profile", playerId);
    await expect.element(alertSwitch()).toBeInTheDocument();

    await flipSwitch();

    await expectText(BLOCKED);
    await expect.element(alertSwitch()).not.toBeChecked();
  });

  test("gives way to a message when the browser cannot show Alerts", async () => {
    vi.stubGlobal("PushManager", undefined);

    await openPage("/profile", playerId);

    await expectText("This browser can't show alerts.");
    await expect.element(alertSwitch()).not.toBeInTheDocument();
  });
});

describe("signing out", () => {
  const signOutButton = () => page.getByRole("button", { name: "Sign out" });

  test("turns this browser's Alerts off first", async () => {
    push.turnOn();
    const app = await openPage("/profile", playerId);

    await signOutButton().click();

    await expect.poll(() => app.signOut).toHaveBeenCalled();
    expect(push.subscription).toBeNull();
    expect(services.received(turnOffAlerts)).toHaveLength(1);
  });

  test("still happens when Gameplay does not answer", async () => {
    push.turnOn();
    services.hold(turnOffAlerts);
    const app = await openPage("/profile", playerId);

    await signOutButton().click();

    await expect.poll(() => app.signOut, { timeout: 5000 }).toHaveBeenCalled();
    expect(push.subscription).toBeNull();
  });

  test("still happens when Gameplay refuses", async () => {
    push.turnOn();
    services.answer(turnOffAlerts, problem(401, "unauthenticated"));
    const app = await openPage("/profile", playerId);

    await signOutButton().click();

    await expect.poll(() => app.signOut).toHaveBeenCalled();
  });
});
