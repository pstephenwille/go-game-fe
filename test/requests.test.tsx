import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { skipWaits, stopSkippingWaits } from "./support/waits.ts";

const readGames = "GET /games";
const FIRST_TRY_AND_THREE_MORE = 4;

let services: FakeServices;

async function openYourGamesUntilTheyFail(): Promise<void> {
  await openPage("/games");
  await expect
    .element(page.getByText("Your Games didn't load. Reload the page."))
    .toBeVisible();
}

beforeEach(() => {
  services = new FakeServices();
  skipWaits();
});

afterEach(stopSkippingWaits);

describe("When a Player's Games can't be fetched, the site tries three more times before saying so", () => {
  test("if the service can't be reached", async () => {
    services.breakRequest(readGames);

    await openYourGamesUntilTheyFail();

    expect(services.received(readGames)).toHaveLength(FIRST_TRY_AND_THREE_MORE);
  });

  test("if the service has an error of its own", async () => {
    services.answerWithoutProblem(readGames, 500);

    await openYourGamesUntilTheyFail();

    expect(services.received(readGames)).toHaveLength(FIRST_TRY_AND_THREE_MORE);
  });
});

describe("When a Player's Games are refused, the site says so without trying again", () => {
  test("if the service says why", async () => {
    services.answer(readGames, problem(401, "unauthenticated"));

    await openYourGamesUntilTheyFail();

    expect(services.received(readGames)).toHaveLength(1);
  });

  test.each([
    ["a web page", "text/html"],
    ["something of no known type", undefined],
  ])("if the refusal is %s", async (_name, mediaType) => {
    services.answerWithoutProblem(readGames, 403, mediaType);

    await openYourGamesUntilTheyFail();

    expect(services.received(readGames)).toHaveLength(1);
  });
});
