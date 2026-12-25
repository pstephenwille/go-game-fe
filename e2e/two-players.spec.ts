import { readFile } from "node:fs/promises";
import { expect, type Page, test } from "@playwright/test";
import {
  type Account,
  createAccount,
  deleteAccount,
  findUserPool,
} from "./accounts.ts";
import { shadeAt } from "./shade.ts";

const CLEANUP_TIMEOUT_MILLISECONDS = 120_000;
const CHALLENGERS_NAME = "Ada.Lovelace";
const YOUR_TURN = "It's your turn.";
const EMPTY_CENTER = { name: "Column 5, row 5, empty" };
const BLACK_CENTER = { name: "Column 5, row 5, black stone" };
const DEAD_WHITE_STONE = { name: /^Column 9, row 9, .*marked dead$/ };
const CHALLENGE_URL = /\/challenges\/[0-9a-f-]{36}$/;

let userPoolId: string;
let challengerAccount: Account;
let friendAccount: Account;

test.beforeAll(async () => {
  userPoolId = await findUserPool();
  challengerAccount = await createAccount(userPoolId);
  friendAccount = await createAccount(userPoolId);
});

test.afterAll(async () => {
  test.setTimeout(CLEANUP_TIMEOUT_MILLISECONDS);
  const accounts = [challengerAccount, friendAccount].filter(Boolean);
  for (const account of accounts) await deleteAccount(userPoolId, account);
});

/** Chrome reports what a Content Security Policy blocked only in the console. */
function recordBlockedLoads(page: Page, blocked: string[]): void {
  page.on("console", (message) => {
    if (message.text().includes("Content Security Policy")) {
      blocked.push(message.text());
    }
  });
}

async function signIn(page: Page, { email, password }: Account) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function placeStone(player: Page, point: string) {
  await expect(player.getByText(YOUR_TURN)).toBeVisible();
  await player.getByRole("button", { name: `${point}, empty` }).click();
}

async function pass(player: Page) {
  await expect(player.getByText(YOUR_TURN)).toBeVisible();
  await player.getByRole("button", { name: "Pass", exact: true }).click();
}

test("a Player challenges a friend, they play a Game that Black wins once White accepts the Dead Stones, and White accepts a Rematch", async ({
  browser,
}) => {
  const challenger = await (await browser.newContext()).newPage();
  const friend = await (await browser.newContext()).newPage();
  const blockedLoads: string[] = [];
  for (const page of [challenger, friend]) {
    recordBlockedLoads(page, blockedLoads);
  }

  await test.step("the challenger, not signed in yet, places a Stone on the practice Board", async () => {
    await challenger.goto("/");
    await challenger.getByRole("button", EMPTY_CENTER).click();
    await expect(challenger.getByRole("button", BLACK_CENTER)).toBeVisible();
  });

  await test.step("the challenger presses Start over, which clears the practice Board", async () => {
    await challenger.getByRole("button", { name: "Start over" }).click();
    await expect(challenger.getByRole("button", EMPTY_CENTER)).toBeVisible();
  });

  await test.step("the challenger signs in and creates a Challenge", async () => {
    await challenger
      .getByRole("button", { name: "Challenge a friend" })
      .click();
    await signIn(challenger, challengerAccount);
    await challenger.getByRole("button", { name: "Create Challenge" }).click();
    await expect(challenger).toHaveURL(CHALLENGE_URL);
  });

  await test.step("the challenger chooses a Player Name on their Profile", async () => {
    await challenger.getByRole("link", { name: "Profile" }).click();
    await challenger.getByLabel("Player Name").fill(CHALLENGERS_NAME);
    await challenger.getByRole("button", { name: "Save" }).click();
    await expect(challenger.getByText("Saved.")).toBeVisible();
  });

  await test.step("the friend follows the Challenge's link, signs in and accepts it", async () => {
    await challenger.goBack();
    const link = await challenger
      .getByLabel("Link for your friend")
      .inputValue();
    await friend.goto(link);
    await signIn(friend, friendAccount);
    await expect(friend.getByText("A 19×19 Game")).toBeVisible();
    await friend.getByRole("button", { name: "Accept" }).click();
  });

  await test.step("the Game opens for both Players with an empty Board", async () => {
    for (const player of [challenger, friend]) {
      await expect(player.getByRole("button", EMPTY_CENTER)).toBeVisible();
    }
  });

  await test.step("the friend sees the challenger's Player Name", async () => {
    await expect(
      friend.getByText(`against ${CHALLENGERS_NAME}.`),
    ).toBeVisible();
  });

  await test.step('the challenger sees "your friend", who has no Player Name yet', async () => {
    await expect(challenger.getByText("against your friend.")).toBeVisible();
  });

  const challengerIsBlack = await challenger
    .getByText("You play Black")
    .isVisible();
  const [black, white] = challengerIsBlack
    ? [challenger, friend]
    : [friend, challenger];

  await test.step("White sees which Color they play", async () => {
    await expect(white.getByText("You play White")).toBeVisible();
  });

  await test.step("Black makes the first Placement", async () => {
    await black.getByRole("button", EMPTY_CENTER).click();
  });

  await test.step("both Players see Black's Stone", async () => {
    for (const player of [black, white]) {
      const blackStone = player.getByRole("button", BLACK_CENTER);
      await expect(blackStone).toBeVisible();
      expect(await shadeAt(blackStone)).toBe("black");
    }
  });

  await test.step("White is told that it's their Turn", async () => {
    await expect(white.getByText(YOUR_TURN)).toBeVisible();
  });

  await test.step("White leaves the Game and finds it again in Your Games", async () => {
    await white.reload();
    await white.getByRole("link", { name: "Your Games" }).click();
    await white.getByRole("link", { name: "You play White" }).click();
    await expect(white.getByRole("button", BLACK_CENTER)).toBeVisible();
  });

  await test.step("White places a Stone in the corner", async () => {
    await placeStone(white, "Column 1, row 1");
  });

  await test.step("Black places a Stone beside White's, taking one of its two Liberties", async () => {
    await placeStone(black, "Column 2, row 1");
  });

  await test.step("White places a Stone elsewhere", async () => {
    await placeStone(white, "Column 9, row 9");
  });

  await test.step("Black takes the corner Stone's last Liberty, which captures it", async () => {
    await placeStone(black, "Column 1, row 2");
  });

  await test.step("both Players see that the captured Stone is gone", async () => {
    for (const player of [black, white]) {
      await expect(
        player.getByRole("button", { name: "Column 1, row 2, black stone" }),
      ).toBeVisible();
      await expect(
        player.getByRole("button", { name: "Column 1, row 1, empty" }),
      ).toBeVisible();
      const whiteStone = player.getByRole("button", {
        name: /^Column 9, row 9, white stone/,
      });
      expect(await shadeAt(whiteStone)).toBe("white");
    }
  });

  await test.step("White passes, and the Game continues because Black has not passed in that Round", async () => {
    await pass(white);
  });

  await test.step("Black passes, starting the next Round", async () => {
    await pass(black);
  });

  await test.step("White passes in the same Round as Black", async () => {
    await pass(white);
  });

  await test.step("Black identifies a White Stone as dead and makes a Dead Stone Proposal", async () => {
    await expect(black.getByText(/Choose the White Stones/)).toBeVisible();
    await black
      .getByRole("button", {
        name: "Column 9, row 9, white stone",
        exact: true,
      })
      .click();
    await expect(black.getByRole("button", DEAD_WHITE_STONE)).toBeVisible();
    await black.getByRole("button", { name: "Propose Dead Stones" }).click();
  });

  await test.step("White sees Black's Candidate and accepts it, which ends the Game", async () => {
    await expect(white.getByRole("button", DEAD_WHITE_STONE)).toBeVisible();
    await white.getByRole("button", { name: "Accept", exact: true }).click();
  });

  await test.step("Black is told that they won", async () => {
    await expect(black.getByText("You won by 353.5 points.")).toBeVisible();
  });

  await test.step("White is told that Black won", async () => {
    const winner = challengerIsBlack ? CHALLENGERS_NAME : "Your friend";
    await expect(
      white.getByText(`${winner} won by 353.5 points.`),
    ).toBeVisible();
  });

  await test.step("Black downloads the ended Game as SGF", async () => {
    const [download] = await Promise.all([
      black.waitForEvent("download"),
      black.getByRole("button", { name: "Download SGF" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^go-game-.*\.sgf$/);
    const sgf = await readFile(await download.path(), "utf8");
    expect(sgf).toContain("RE[B+353.5]");
  });

  await test.step("Black offers a Rematch and waits for White's answer", async () => {
    await black.getByRole("button", { name: "Rematch", exact: true }).click();
    await expect(black.getByText(/^Waiting for .* Rematch\.$/)).toBeVisible();
  });

  await test.step("White sees the offer on the ended Game's page and accepts it", async () => {
    await expect(white.getByText(/offers you a Rematch\.$/)).toBeVisible();
    await white.getByRole("button", { name: "Accept", exact: true }).click();
  });

  await test.step("a new Game with an empty Board opens for each Player who still has the ended Game open, which here is both", async () => {
    for (const player of [black, white]) {
      await expect(player.getByRole("button", EMPTY_CENTER)).toBeVisible();
      await expect(
        player.getByText(/^You play (Black|White) against/),
      ).toBeVisible();
    }
    expect(black.url()).toBe(white.url());
  });

  await test.step("Black signs out and sees the practice Board", async () => {
    await black.getByRole("button", { name: "Sign out" }).click();
    await expect(
      black.getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await expect(black.getByRole("button", EMPTY_CENTER)).toBeVisible();
  });

  expect(blockedLoads).toEqual([]);
});
