import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import {
  CHALLENGE_CREATED_AT,
  FakeServices,
  problem,
} from "./support/fake-services.ts";
import {
  LOADING,
  openPage,
  openPageAs,
  player,
  VISITOR,
} from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const challengeId = crypto.randomUUID();
const creator = crypto.randomUUID();
const challengePath = `/challenges/${challengeId}`;

let services: FakeServices;

const menuButton = () => page.getByRole("button", { name: "Menu" });
const yourGamesHeading = () =>
  page.getByRole("heading", { name: "Your Games" });
const challengeButton = () =>
  page.getByRole("button", { name: "Challenge a friend" });

beforeEach(() => {
  services = new FakeServices();
  services.answer(`GET ${challengePath}`, problem(404, "challenge-not-found"));
});

describe("on a computer", () => {
  beforeEach(useComputerScreen);

  test("Your Games leads to the Player's Games", async () => {
    const app = await openPage(challengePath);

    await page.getByRole("link", { name: "Your Games" }).click();

    await expect.element(yourGamesHeading()).toBeVisible();
    expect(app.path()).toBe("/games");
  });

  test("Home leads a signed-in Player to the practice Board", async () => {
    const app = await openPage(challengePath);

    await page.getByRole("link", { name: "Home" }).click();

    await expect.element(page.getByText("Black's turn.")).toBeVisible();
    expect(app.path()).toBe("/");
  });

  test("Sign out signs the Player out", async () => {
    const app = await openPage(challengePath);

    await page.getByRole("button", { name: "Sign out" }).click();

    expect(app.signOut).toHaveBeenCalledOnce();
  });
});

test("an address that leads nowhere says that there is no such page", async () => {
  await openPageAs(VISITOR, "/somewhere");

  await expect.element(page.getByText("There is no such page.")).toBeVisible();
});

test("a visitor is offered Sign in instead of Profile and Sign out", async () => {
  await useComputerScreen();
  const app = await openPageAs(VISITOR, "/somewhere");

  await page.getByRole("link", { name: "Sign in" }).click();

  await expect.poll(() => app.path()).toBe("/sign-in");
  await expect.element(page.getByLabelText("Email")).toBeVisible();
  expect(page.getByText(/^(Your Games|Profile|Sign out)$/).query()).toBeNull();
});

test("signing out leads to the landing page", async () => {
  await useComputerScreen();
  const app = await openPage(challengePath);

  await page.getByRole("button", { name: "Sign out" }).click();
  await app.become(VISITOR);

  await expect.element(page.getByText("Black's turn.")).toBeVisible();
  expect(app.path()).toBe("/");
});

test("a visitor on a phone is offered Sign in too", async () => {
  await usePhoneScreen();
  const app = await openPageAs(VISITOR, "/somewhere");

  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("menuitem", { name: "Sign in" }).click();

  await expect.poll(() => app.path()).toBe("/sign-in");
});

test("signing in from the menu leads to Your Games", async () => {
  const app = await openPageAs(VISITOR, "/sign-in");

  await app.become(player());

  await expect.element(yourGamesHeading()).toBeVisible();
  expect(app.path()).toBe("/games");
});

test("a visitor who opens Your Games is asked to sign in, then sees it", async () => {
  const app = await openPageAs(VISITOR, "/games");
  await expect.element(page.getByLabelText("Email")).toBeVisible();

  await app.become(player());

  await expect.element(yourGamesHeading()).toBeVisible();
});

test("neither is offered before the site knows who is signed in", async () => {
  await useComputerScreen();
  await openPageAs(LOADING, "/somewhere");

  await expect.element(page.getByRole("link", { name: "Home" })).toBeVisible();
  expect(page.getByText(/^Sign (in|out)$/).query()).toBeNull();
});

describe("on a phone", () => {
  beforeEach(usePhoneScreen);

  function expectNoSidewaysScroll(): void {
    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  }

  test("the landing page fits", async () => {
    await openPage("/");
    await expect.element(page.getByText("Black's turn.")).toBeVisible();

    expectNoSidewaysScroll();
  });

  test("Your Games fits", async () => {
    await openPage("/games");
    await expect.element(yourGamesHeading()).toBeVisible();

    expectNoSidewaysScroll();
  });

  test("a Challenge to send fits", async () => {
    services.answer(`GET ${challengePath}`, {
      status: 200,
      body: {
        challengeId,
        status: "pending",
        boardSize: 9,
        creatorPlayerId: creator,
        createdAt: CHALLENGE_CREATED_AT,
      },
    });
    await openPage(challengePath, creator);
    await expect
      .element(page.getByLabelText("Link for your friend"))
      .toBeVisible();

    expectNoSidewaysScroll();
  });

  test("a Challenge to accept fits", async () => {
    services.answer(`GET ${challengePath}`, {
      status: 200,
      body: {
        challengeId,
        status: "pending",
        boardSize: 19,
        creatorPlayerId: crypto.randomUUID(),
        createdAt: CHALLENGE_CREATED_AT,
      },
    });
    await openPage(challengePath);
    await expect
      .element(page.getByRole("button", { name: "Accept" }))
      .toBeVisible();

    expectNoSidewaysScroll();
  });

  test("a Game fits", async () => {
    const gameId = crypto.randomUUID();
    const playerId = crypto.randomUUID();
    const opponentId = crypto.randomUUID();
    const playerName = "a".repeat(30);
    services.answer(`GET /players/${opponentId}`, {
      status: 200,
      body: { playerId: opponentId, playerName },
    });
    services.answer(`GET /games/${gameId}`, {
      status: 200,
      body: {
        gameId,
        blackPlayerId: opponentId,
        whitePlayerId: playerId,
        boardSize: 9,
        startedAt: "2026-12-22T09:00:00.000Z",
        moves: [],
      },
    });
    await openPage(`/games/${gameId}`, playerId);
    await expect
      .element(page.getByText(`It's ${playerName}'s turn.`))
      .toBeVisible();

    expectNoSidewaysScroll();
  });

  test.each([
    [
      "a Player",
      player(),
      ["Home", "Your Games", "Help Bot", "Profile", "Sign out"],
    ],
    ["a visitor", VISITOR, ["Home", "Help Bot", "Sign in"]],
  ])(
    "the menu offers %s only their own choices",
    async (_name, account, choices) => {
      await openPageAs(account, "/");

      await menuButton().click();

      await expect.element(page.getByRole("menu")).toBeVisible();
      expect(
        page
          .getByRole("menuitem")
          .elements()
          .map((choice) => choice.textContent),
      ).toEqual(choices);
    },
  );

  test("the choices are hidden until the menu is opened", async () => {
    await openPage(challengePath);
    await expect.element(menuButton()).toBeVisible();
    expect(page.getByText("Sign out").query()).not.toBeVisible();

    await menuButton().click();

    await expect
      .element(page.getByRole("menuitem", { name: "Sign out" }))
      .toBeVisible();
  });

  test("Your Games leads to the Player's Games", async () => {
    const app = await openPage(challengePath);

    await menuButton().click();
    await page.getByRole("menuitem", { name: "Your Games" }).click();

    await expect.poll(() => app.path()).toBe("/games");
  });

  test("Home leads a signed-in Player to the practice Board", async () => {
    const app = await openPage(challengePath);

    await menuButton().click();
    await page.getByRole("menuitem", { name: "Home" }).click();

    await expect.element(page.getByText("Black's turn.")).toBeVisible();
    expect(app.path()).toBe("/");
  });

  test("Sign out signs the Player out", async () => {
    const app = await openPage(challengePath);

    await menuButton().click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect.poll(() => app.signOut.mock.calls.length).toBe(1);
  });

  test("a Player finds the Challenge a friend button on the Your Games page, not in the menu", async () => {
    await openPage("/games");
    await expect.element(challengeButton()).toBeInViewport();

    await menuButton().click();

    await expect
      .element(page.getByRole("menuitem", { name: "Your Games" }))
      .toBeVisible();
    expect(
      page.getByRole("menuitem", { name: "Challenge a friend" }).query(),
    ).toBeNull();
  });

  test("a visitor finds the Challenge a friend button on the front page, not in the menu", async () => {
    await openPageAs(VISITOR, "/");
    await expect.element(challengeButton()).toBeInViewport();

    await menuButton().click();

    await expect
      .element(page.getByRole("menuitem", { name: "Sign in" }))
      .toBeVisible();
    expect(
      page.getByRole("menuitem", { name: "Challenge a friend" }).query(),
    ).toBeNull();
  });

  test("Escape closes the menu and returns to its button", async () => {
    await openPage(challengePath);
    await menuButton().click();
    await expect.element(page.getByRole("menu")).toBeVisible();

    await userEvent.keyboard("{Escape}");

    await expect.element(page.getByRole("menu")).not.toBeInTheDocument();
    await expect.element(menuButton()).toHaveFocus();
  });
});
