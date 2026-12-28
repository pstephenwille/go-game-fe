import "../src/styles.css";
import { beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage, openPageAs, player, VISITOR } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const playerId = crypto.randomUUID();
const readPlayer = `GET /players/${playerId}`;
const choosePlayerName = "PUT /player-name";
const NAME_RULES =
  "Use 6 to 30 letters, numbers or periods. A period can't come first, last or right after another.";

let services: FakeServices;

const nameBox = () => page.getByLabelText("Player Name");
const saveButton = () => page.getByRole("button", { name: "Save" });

function setPlayerName(playerName?: string): void {
  services.answer(readPlayer, { status: 200, body: { playerId, playerName } });
}

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

async function chooseName(playerName: string): Promise<void> {
  await nameBox().fill(playerName);
  await saveButton().click();
}

beforeEach(async () => {
  services = new FakeServices();
  await useComputerScreen();
});

test("a Player opens their profile from the menu", async () => {
  setPlayerName();
  const app = await openPage("/games", playerId);

  await page.getByRole("link", { name: "Profile" }).click();

  await expect.element(nameBox()).toBeVisible();
  expect(app.path()).toBe("/profile");
});

test("a Player with a name sees it and their email", async () => {
  setPlayerName("Ada.Lovelace");

  await openPage("/profile", playerId);

  await expect.element(nameBox()).toHaveValue("Ada.Lovelace");
  await expectText("player@example.com");
  await expectText("Only you can see this.");
  await expectText("Other Players see this name.");
  await expectText(NAME_RULES);
});

test("a Player without a name sees an empty box", async () => {
  setPlayerName();

  await openPage("/profile", playerId);

  await expect.element(nameBox()).toHaveValue("");
  await expect.element(saveButton()).toBeDisabled();
});

test("a visitor is asked to sign in first", async () => {
  setPlayerName("Ada.Lovelace");
  const app = await openPageAs(VISITOR, "/profile");
  await expect
    .element(page.getByRole("button", { name: "Sign in" }))
    .toBeVisible();

  await app.become(player(playerId));

  await expect.element(nameBox()).toHaveValue("Ada.Lovelace");
});

test("a Player cannot overwrite a name that did not load", async () => {
  services.answer(readPlayer, problem(401, "unauthenticated"));

  await openPage("/profile", playerId);

  await expectText("Your profile didn't load. Reload the page.");
  await expect.element(nameBox()).not.toBeInTheDocument();
});

test("a profile that is still loading says so", async () => {
  setPlayerName("Ada.Lovelace");
  const letPlayerBeRead = services.hold(readPlayer);
  await openPage("/profile", playerId);

  await expectText("Loading…");
  letPlayerBeRead();

  await expect.element(nameBox()).toHaveValue("Ada.Lovelace");
});

test("a Player saves a name", async () => {
  setPlayerName();
  services.answer(choosePlayerName, {
    status: 200,
    body: { playerId, playerName: "Ada.Lovelace" },
  });
  await openPage("/profile", playerId);

  await chooseName("Ada.Lovelace");

  await expectText("Saved.");
  expect(services.received(choosePlayerName)).toMatchObject([
    { body: { playerName: "Ada.Lovelace" } },
  ]);
});

test("a saved name is still there on returning to the profile", async () => {
  setPlayerName("Previous");
  services.answer(choosePlayerName, {
    status: 200,
    body: { playerId, playerName: "Ada.Lovelace" },
  });
  await openPage("/profile", playerId);
  await chooseName("Ada.Lovelace");
  await expectText("Saved.");
  services.hold(readPlayer);

  await page.getByRole("link", { name: "Your Games" }).click();
  await page.getByRole("link", { name: "Profile" }).click();

  await expect.element(nameBox()).toHaveValue("Ada.Lovelace");
});

test("editing a saved name takes back that it is saved", async () => {
  setPlayerName();
  services.answer(choosePlayerName, {
    status: 200,
    body: { playerId, playerName: "Ada.Lovelace" },
  });
  await openPage("/profile", playerId);
  await chooseName("Ada.Lovelace");
  await expectText("Saved.");

  await nameBox().fill("Ada.Byron");

  await expect.element(page.getByText("Saved.")).not.toBeInTheDocument();
});

test("a space that a phone's keyboard adds is dropped", async () => {
  setPlayerName();
  services.answer(choosePlayerName, {
    status: 200,
    body: { playerId, playerName: "Ada.Lovelace" },
  });
  await openPage("/profile", playerId);

  await chooseName("Ada.Lovelace ");

  await expectText("Saved.");
  await expect.element(nameBox()).toHaveValue("Ada.Lovelace");
  expect(services.received(choosePlayerName)).toMatchObject([
    { body: { playerName: "Ada.Lovelace" } },
  ]);
});

test("a blank name cannot be saved", async () => {
  setPlayerName("Ada.Lovelace");
  await openPage("/profile", playerId);

  await nameBox().fill("   ");

  await expect.element(saveButton()).toBeDisabled();
});

test("the box takes only 30 characters", async () => {
  setPlayerName();
  await openPage("/profile", playerId);

  await expect.element(nameBox()).toHaveAttribute("maxlength", "30");
});

test("a name that breaks the rules is kept, to be corrected", async () => {
  setPlayerName();
  services.answer(choosePlayerName, problem(400, "invalid-player-name"));
  services.allowBadRequests = true;
  await openPage("/profile", playerId);

  await chooseName("Ada Lovelace");

  await expectText(`That name can't be used. ${NAME_RULES}`);
  await expect.element(nameBox()).toHaveValue("Ada Lovelace");
});

test("a name that could not be saved is kept, to be tried again", async () => {
  setPlayerName();
  await openPage("/profile", playerId);

  await chooseName("Ada.Lovelace");

  await expectText("That didn't work. Try again.");
  await expect.element(nameBox()).toHaveValue("Ada.Lovelace");
});

describe("on a phone", () => {
  beforeEach(usePhoneScreen);

  test("the profile opens from the menu, and fits", async () => {
    setPlayerName("a".repeat(30));
    await openPage("/games", playerId);

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("menuitem", { name: "Profile" }).click();

    await expect.element(nameBox()).toBeVisible();
    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});
