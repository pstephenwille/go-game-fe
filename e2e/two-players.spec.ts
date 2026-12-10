import { expect, type Page, test } from "@playwright/test";
import {
  type Account,
  createAccount,
  deleteAccount,
  findUserPool,
} from "./accounts.ts";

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
  const accounts = [creatorAccount, friendAccount].filter(Boolean);
  for (const account of accounts) await deleteAccount(userPoolId, account);
});

async function signIn(page: Page, { email, password }: Account) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("two Players meet through a Challenge, and one sees the other's Stone", async ({
  browser,
}) => {
  const creator = await (await browser.newContext()).newPage();
  const friend = await (await browser.newContext()).newPage();

  await creator.goto("/");
  await signIn(creator, creatorAccount);
  await creator.getByRole("button", { name: "Challenge a friend" }).click();
  const link = await creator.getByLabel("Link for your friend").inputValue();

  await friend.goto(link);
  await signIn(friend, friendAccount);
  await friend.getByRole("button", { name: "Accept" }).click();

  for (const player of [creator, friend]) {
    await expect(player.getByRole("button", EMPTY_CENTER)).toBeVisible();
  }
  const creatorIsBlack = await creator.getByText("You play Black.").isVisible();
  const [black, white] = creatorIsBlack ? [creator, friend] : [friend, creator];
  await expect(white.getByText("You play White.")).toBeVisible();

  await black.getByRole("button", EMPTY_CENTER).click();

  for (const player of [black, white]) {
    await expect(player.getByRole("button", BLACK_CENTER)).toBeVisible();
  }
  await expect(white.getByText(YOUR_TURN)).toBeVisible();

  await white.reload();
  await expect(white.getByRole("button", BLACK_CENTER)).toBeVisible();

  await black.getByRole("button", { name: "Sign out" }).click();
  await expect(
    black.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
});
