import "../src/styles.css";
import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { point, touch } from "./support/board.ts";
import { CHALLENGE_CREATED_AT, FakeServices } from "./support/fake-services.ts";
import { openPage, openPageAs, VISITOR } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const LESSON_LINK = "Learn to capture Stones";

let services: FakeServices;

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const whiteStones = () => page.getByRole("button", { name: /white stone/ });
const blackStones = () => page.getByRole("button", { name: /black stone/ });

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text, { exact: true })).toBeVisible();
}

function openLesson() {
  return openPageAs(VISITOR, "/learn");
}

async function finishLibertiesStep(): Promise<void> {
  await point(5, 4, "empty").click();
  await button("Next").click();
  await expectText("Step 2 of 3");
}

async function finishCaptureStep(): Promise<void> {
  await point(5, 6, "empty").click();
  await button("Next").click();
  await expectText("Step 3 of 3");
}

beforeEach(async () => {
  services = new FakeServices();
  await useComputerScreen();
});

describe("The first step of the lesson, about Liberties", () => {
  it("shows a visitor without an account one White Stone, and asks for a Black Stone on one of its Liberties", async () => {
    await openLesson();

    await expect
      .element(page.getByRole("heading", { name: "Learn to capture Stones" }))
      .toBeVisible();
    await expectText("Step 1 of 3");
    await expectText(
      "The empty Points next to a Stone along the lines are its Liberties. This one has four. Place a Black Stone on one of them.",
    );
    await expect.element(point(5, 5, "white stone")).toBeVisible();
    await expect.poll(() => whiteStones().elements().length).toBe(1);
    expect(blackStones().elements()).toHaveLength(0);
  });

  it.each([
    [5, 4],
    [4, 5],
    [6, 5],
    [5, 6],
  ])(
    "accepts the Liberty at column %i, row %i, and says that three are left",
    async (column, row) => {
      await openLesson();

      await point(column, row, "empty").click();

      await expect.element(point(column, row, "black stone")).toBeVisible();
      await expectText("Now it has three.");
      await expect.element(button("Next")).toBeVisible();
    },
  );

  it("places no Stone on a Point that isn't one of its Liberties, says why, and lets the learner try again", async () => {
    await openLesson();

    await point(4, 4, "empty").click();

    await expectText(
      "That Point isn't next to the White Stone along a line. Try again.",
    );
    await expect.element(point(4, 4, "empty")).toBeVisible();
    await expect.element(button("Next")).not.toBeInTheDocument();

    await point(5, 4, "empty").click();
    await expectText("Now it has three.");
  });

  it("says so when the learner chooses the White Stone itself", async () => {
    await openLesson();

    await point(5, 5, "white stone").click();

    await expectText("There is already a Stone on that Point.");
  });

  it("leads to the next step, and doesn't offer Challenge a friend yet", async () => {
    await openLesson();

    await point(5, 4, "empty").click();

    await expect.element(button("Next")).toBeVisible();
    await expect.element(button("Challenge a friend")).not.toBeInTheDocument();
  });

  it("places no second Stone after the right one", async () => {
    await openLesson();
    await point(5, 4, "empty").click();
    await expectText("Now it has three.");

    await point(4, 5, "empty").click();

    await expect.element(point(4, 5, "empty")).toBeVisible();
  });
});

describe("The second step of the lesson, about Capture", () => {
  beforeEach(async () => {
    await openLesson();
    await finishLibertiesStep();
  });

  it("removes the White Stone when the learner takes its last Liberty", async () => {
    await expectText(
      "This White Stone has one Liberty left. Take its last Liberty.",
    );
    await expect.element(point(5, 5, "white stone")).toBeVisible();

    await point(5, 6, "empty").click();

    await expect.element(point(5, 5, "empty")).toBeVisible();
    await expectText("You captured it.");
  });

  it("keeps the White Stone when the learner chooses another Point, and says why", async () => {
    await point(1, 1, "empty").click();

    await expectText("That Point isn't its last Liberty. Try again.");
    await expect.element(point(5, 5, "white stone")).toBeVisible();
  });
});

describe("The third step of the lesson, about Strings", () => {
  beforeEach(async () => {
    await openLesson();
    await finishLibertiesStep();
    await finishCaptureStep();
  });

  it("keeps both White Stones when the learner chooses another Point, says why, and doesn't offer Challenge a friend yet", async () => {
    await point(1, 1, "empty").click();

    await expectText("That Point isn't their last Liberty. Try again.");
    await expect.poll(() => whiteStones().elements().length).toBe(2);
    await expect.element(button("Challenge a friend")).not.toBeInTheDocument();
  });

  it("removes both connected White Stones when the learner takes their last shared Liberty, and ends with Challenge a friend", async () => {
    await expectText(
      "Connected Stones are captured together. These two have one Liberty left. Capture both.",
    );
    await expect.poll(() => whiteStones().elements().length).toBe(2);

    await point(6, 6, "empty").click();

    await expectText("You captured both.");
    await expect.poll(() => whiteStones().elements().length).toBe(0);
    await expect.element(button("Challenge a friend")).toBeVisible();
    await expect.element(button("Next")).not.toBeInTheDocument();
  });
});

describe("The lesson on a phone", () => {
  beforeEach(usePhoneScreen);

  it("previews a Stone at the first touch and places it at the second, as in a Game", async () => {
    await openLesson();
    await expect.element(point(5, 4, "empty")).toBeVisible();

    touch(point(5, 4, "empty"));
    await expectText("Tap the same Point again to place your Stone.");
    touch(point(5, 4, "empty"));

    await expectText("Now it has three.");
  });

  it("fits the width of the screen", async () => {
    await openLesson();
    await expectText("Step 1 of 3");

    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});

describe("Finding the lesson", () => {
  it("a visitor can open it from the landing page", async () => {
    const opened = await openPageAs(VISITOR, "/");

    await page.getByRole("link", { name: LESSON_LINK }).click();

    await expect.poll(() => opened.path()).toBe("/learn");
  });

  it("a friend can open it in a new tab from the page where they accept a Challenge, so the Challenge stays open", async () => {
    const challengeId = crypto.randomUUID();
    services.answer(`GET /challenges/${challengeId}`, {
      status: 200,
      body: {
        challengeId,
        status: "pending",
        boardSize: 9,
        creatorPlayerId: crypto.randomUUID(),
        createdAt: CHALLENGE_CREATED_AT,
      },
    });
    await openPage(`/challenges/${challengeId}`);

    const link = page.getByRole("link", {
      name: `${LESSON_LINK} (opens in a new tab)`,
    });
    await expect.element(link).toHaveAttribute("href", "/learn");
    await expect.element(link).toHaveAttribute("target", "_blank");
    await expect.element(button("Accept")).toBeVisible();
  });
});
