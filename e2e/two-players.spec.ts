import { expect, type Page, test } from "@playwright/test";
import {
  type Account,
  createAccount,
  deleteAccount,
  findUserPool,
} from "./accounts.ts";
import { shadeAt } from "./shade.ts";

const CLEANUP_TIMEOUT_MILLISECONDS = 120_000;
const CREATORS_NAME = "Ada.Lovelace";
const YOUR_TURN = "It's your turn.";
const EMPTY_CENTER = { name: "Column 5, row 5, empty" };
const BLACK_CENTER = { name: "Column 5, row 5, black stone" };

let userPoolId: string;
let creatorAccount: Account;
let friendAccount: Account;

test.beforeAll(async () => {
  userPoolId = await findUserPool();
  creatorAccount = await createAccount(userPoolId);
  friendAccount = await createAccount(userPoolId);
});

test.afterAll(async () => {
  test.setTimeout(CLEANUP_TIMEOUT_MILLISECONDS);
  const accounts = [creatorAccount, friendAccount].filter(Boolean);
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

test("two Players meet through a Challenge and play to a winner", async ({
  browser,
}) => {
  const creator = await (await browser.newContext()).newPage();
  const friend = await (await browser.newContext()).newPage();
  const blockedLoads: string[] = [];
  for (const page of [creator, friend]) recordBlockedLoads(page, blockedLoads);

  await creator.goto("/");
  await creator.getByRole("button", EMPTY_CENTER).click();
  await expect(creator.getByRole("button", BLACK_CENTER)).toBeVisible();
  await creator.getByRole("button", { name: "Challenge a friend" }).click();
  await signIn(creator, creatorAccount);
  await creator.getByRole("button", { name: "Create Challenge" }).click();
  const challengeUrl = /\/challenges\/[0-9a-f-]{36}$/;
  await expect(creator).toHaveURL(challengeUrl);
  await creator.getByRole("link", { name: "Profile" }).click();
  await creator.getByLabel("Player Name").fill(CREATORS_NAME);
  await creator.getByRole("button", { name: "Save" }).click();
  await expect(creator.getByText("Saved.")).toBeVisible();
  await creator.goBack();
  const link = await creator.getByLabel("Link for your friend").inputValue();

  await friend.goto(link);
  await signIn(friend, friendAccount);
  await expect(friend.getByText("A 19×19 Game")).toBeVisible();
  await friend.getByRole("button", { name: "Accept" }).click();

  for (const player of [creator, friend]) {
    await expect(player.getByRole("button", EMPTY_CENTER)).toBeVisible();
  }
  await expect(friend.getByText(`against ${CREATORS_NAME}.`)).toBeVisible();
  await expect(creator.getByText("against your friend.")).toBeVisible();
  const creatorIsBlack = await creator.getByText("You play Black").isVisible();
  const [black, white] = creatorIsBlack ? [creator, friend] : [friend, creator];
  await expect(white.getByText("You play White")).toBeVisible();

  await black.getByRole("button", EMPTY_CENTER).click();

  for (const player of [black, white]) {
    await expect(player.getByRole("button", BLACK_CENTER)).toBeVisible();
    expect(
      await shadeAt(player, player.getByRole("button", BLACK_CENTER)),
    ).toBe("black");
  }
  await expect(white.getByText(YOUR_TURN)).toBeVisible();

  await white.reload();
  await white.getByRole("link", { name: "Your Games" }).click();
  await white.getByRole("link", { name: "You play White" }).click();
  await expect(white.getByRole("button", BLACK_CENTER)).toBeVisible();

  const turns = [
    { player: white, point: "Column 1, row 1" },
    { player: black, point: "Column 2, row 1" },
    { player: white, point: "Column 9, row 9" },
    { player: black, point: "Column 1, row 2" },
  ];
  for (const { player, point } of turns) {
    await expect(player.getByText(YOUR_TURN)).toBeVisible();
    await player.getByRole("button", { name: `${point}, empty` }).click();
  }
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
    expect(await shadeAt(player, whiteStone)).toBe("white");
  }

  for (const player of [white, black, white]) {
    await expect(player.getByText(YOUR_TURN)).toBeVisible();
    await player.getByRole("button", { name: "Pass", exact: true }).click();
  }
  await expect(black.getByText(/Choose the White Stones/)).toBeVisible();
  await black
    .getByRole("button", { name: "Column 9, row 9, white stone", exact: true })
    .click();
  await expect(
    black.getByRole("button", { name: /^Column 9, row 9, .*marked dead$/ }),
  ).toBeVisible();
  await black.getByRole("button", { name: "Propose Dead Stones" }).click();
  await expect(
    white.getByRole("button", { name: /^Column 9, row 9, .*marked dead$/ }),
  ).toBeVisible();
  await white.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(black.getByText("You won by 353.5 points.")).toBeVisible();
  await expect(
    white.getByText(
      `${creatorIsBlack ? CREATORS_NAME : "Your friend"} won by 353.5 points.`,
    ),
  ).toBeVisible();

  await black.getByRole("button", { name: "Sign out" }).click();
  await expect(
    black.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(black.getByRole("button", EMPTY_CENTER)).toBeVisible();
  expect(blockedLoads).toEqual([]);
});
