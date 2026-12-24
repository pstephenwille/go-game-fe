import { beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { point, touch } from "./support/board.ts";
import { CHALLENGE_CREATED_AT, FakeServices } from "./support/fake-services.ts";
import {
  LOADING,
  openPage,
  openPageAs,
  player,
  VISITOR,
} from "./support/open-page.tsx";

let services: FakeServices;

const board = () => page.getByRole("button", { name: /^Column/ });
const challengeButton = () =>
  page.getByRole("button", { name: "Challenge a friend" });

const passButton = () => page.getByRole("button", { name: "Pass" });
const startOverButton = () => page.getByRole("button", { name: "Start over" });

async function expectText(text: string | RegExp): Promise<void> {
  await expect.element(page.getByText(text)).toBeVisible();
}

function openLandingPage() {
  return openPageAs(VISITOR, "/");
}

beforeEach(() => {
  services = new FakeServices();
});

test("a visitor sees what the site is for, and an empty Board", async () => {
  await openLandingPage();

  await expect
    .element(page.getByRole("heading", { name: "Play Go with a friend" }))
    .toBeVisible();
  await expect.element(challengeButton()).toBeVisible();
  await expectText("Black's turn.");
  await expect.element(point(5, 5, "empty")).toBeVisible();
  await expect.element(point(19, 19, "empty")).toBeVisible();
  expect(board().elements()).toHaveLength(361);
  expect(page.getByLabelText("Email").query()).toBeNull();
});

test("a signed-in Player sees the same landing page, and can place Stones on its practice Board", async () => {
  await openPage("/");

  await expect
    .element(page.getByRole("heading", { name: "Play Go with a friend" }))
    .toBeVisible();
  await expect.element(challengeButton()).toBeVisible();
  await point(5, 5, "empty").click();

  await expect.element(point(5, 5, "black stone")).toBeVisible();
  await expectText("White's turn.");
});

test("the landing page waits until the site knows who is signed in", async () => {
  await openPageAs(LOADING, "/");

  await expectText("Loading…");
  expect(challengeButton().query()).toBeNull();
});

describe("On the practice Board", () => {
  test("a visitor places Stones for both sides", async () => {
    await openLandingPage();

    await point(5, 5, "empty").click();
    await expect.element(point(5, 5, "black stone")).toBeVisible();
    await expectText("White's turn.");

    await point(6, 5, "empty").click();
    await expect.element(point(6, 5, "white stone")).toBeVisible();
    await expectText("Black's turn.");
    expect(services.requests).toEqual([]);
  });

  test("a Capture removes the Stone", async () => {
    await openLandingPage();

    await point(2, 1, "empty").click();
    await point(1, 1, "empty").click();
    await point(1, 2, "empty").click();

    await expect.element(point(1, 1, "empty")).toBeVisible();
    await expect.element(point(1, 2, "black stone")).toBeVisible();
  });

  test("an illegal Placement is refused, with the reason", async () => {
    await openLandingPage();

    await point(5, 5, "empty").click();
    await point(5, 5, "black stone").click();

    await expectText("There is already a Stone on that Point.");
    await expectText("White's turn.");

    await point(6, 5, "empty").click();

    await expect
      .element(page.getByText("There is already a Stone on that Point."))
      .not.toBeInTheDocument();
  });

  test("touching an empty Point previews a Stone, and touching it again places it", async () => {
    await openLandingPage();
    await expect.element(point(4, 4, "empty")).toBeVisible();

    touch(point(4, 4, "empty"));
    await expectText("Tap the same Point again to place your Stone.");
    expect(point(4, 4, "black stone").query()).toBeNull();
    touch(point(4, 4, "empty"));

    await expect.element(point(4, 4, "black stone")).toBeVisible();
  });

  test("passing gives the other side the turn", async () => {
    await openLandingPage();

    await passButton().click();

    await expectText("Black passed. White's turn.");
  });

  test("once both sides pass, the dead White Stones are chosen and the Game is scored", async () => {
    await openLandingPage();
    await point(5, 5, "empty").click();
    await point(19, 19, "empty").click();
    await passButton().click();
    await expectText("Black passed. White's turn.");
    await passButton().click();
    await expectText(
      "Both sides passed. Choose the White Stones that are dead, then score the Game.",
    );
    await expect.element(passButton()).not.toBeInTheDocument();

    await point(19, 19, "white stone").click();
    await page.getByRole("button", { name: "Score" }).click();

    await expectText("Black won by 353.5 points.");
    await expect
      .element(
        page.getByRole("row", { name: "Black 1 360 – 361", exact: true }),
      )
      .toBeVisible();
    expect(page.getByTestId("surrounded-mark").elements()).toHaveLength(360);

    await page.getByRole("button", { name: /^Column 1, row 1,/ }).click();
    expect(
      page.getByRole("button", { name: /white stone$/ }).query(),
    ).toBeNull();
    expect(services.requests).toEqual([]);
  });

  test("a Black Stone cannot be chosen as dead in practice, with the reason", async () => {
    await openLandingPage();
    await point(5, 5, "empty").click();
    await passButton().click();
    await passButton().click();
    await passButton().click();
    await expectText(/Both sides passed/);

    await point(5, 5, "black stone").click();

    await expectText("Only your Opponent's Stones can be marked dead.");
  });

  test("the Start over button clears the Board", async () => {
    await openLandingPage();
    await point(5, 5, "empty").click();
    await point(5, 5, "black stone").click();
    await expectText("There is already a Stone on that Point.");

    await startOverButton().click();

    await expect.element(point(5, 5, "empty")).toBeVisible();
    await expectText("Black's turn.");
    await expect
      .element(page.getByText("There is already a Stone on that Point."))
      .not.toBeInTheDocument();
  });

  test("there is nothing to start over before the first Move", async () => {
    await openLandingPage();

    await expect.element(startOverButton()).toBeDisabled();
  });
});

test("a visitor who challenges a friend gets the link after signing in", async () => {
  const challengeId = crypto.randomUUID();
  const creator = crypto.randomUUID();
  const pending = {
    challengeId,
    status: "pending",
    boardSize: 9,
    creatorPlayerId: creator,
    createdAt: CHALLENGE_CREATED_AT,
  };
  services.answer("POST /challenges", { status: 201, body: pending });
  services.answer(`GET /challenges/${challengeId}`, {
    status: 200,
    body: pending,
  });
  const app = await openLandingPage();

  await challengeButton().click();
  await expect.element(page.getByLabelText("Email")).toBeVisible();
  expect(services.requests).toEqual([]);
  await app.become(player(creator));
  await page.getByRole("button", { name: "Create Challenge" }).click();

  await expect
    .element(page.getByLabelText("Link for your friend"))
    .toBeVisible();
  expect(app.path()).toBe(`/challenges/${challengeId}`);
  expect(services.received("POST /challenges")).toHaveLength(1);
});

test("a visitor who goes back instead challenges no one", async () => {
  const app = await openLandingPage();
  await challengeButton().click();
  await expect.element(page.getByLabelText("Email")).toBeVisible();

  app.goBack();
  await expectText("Black's turn.");
  await app.become(player());

  await expect.element(challengeButton()).toBeVisible();
  expect(services.received("POST /challenges")).toEqual([]);
});

test("a Challenge that fails can be tried again", async () => {
  const challengeId = crypto.randomUUID();
  const creator = crypto.randomUUID();
  const pending = {
    challengeId,
    status: "pending",
    boardSize: 9,
    creatorPlayerId: creator,
    createdAt: CHALLENGE_CREATED_AT,
  };
  services.answer(`GET /challenges/${challengeId}`, {
    status: 200,
    body: pending,
  });
  await openPage("/challenges/new", creator);
  await page.getByRole("button", { name: "Create Challenge" }).click();
  await expectText("That didn't work. Try again.");

  services.answer("POST /challenges", { status: 201, body: pending });
  await page.getByRole("button", { name: "Create Challenge" }).click();

  await expect
    .element(page.getByLabelText("Link for your friend"))
    .toBeVisible();
});
