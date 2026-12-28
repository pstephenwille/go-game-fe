import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { FakeServices } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { skipWaits, stopSkippingWaits } from "./support/waits.ts";

const gameId = crypto.randomUUID();
const playerId = crypto.randomUUID();

/** These tests have their own file, because the rules engine stays loaded once any test has loaded it. */
describe("When the rules engine can't be loaded", () => {
  beforeEach(() => {
    const services = new FakeServices();
    services.breakEngine();
    services.answer(`GET /games/${gameId}`, {
      status: 200,
      body: {
        gameId,
        blackPlayerId: playerId,
        whitePlayerId: crypto.randomUUID(),
        boardSize: 9,
        startedAt: "2026-12-22T09:00:00.000Z",
        moves: [],
      },
    });
    skipWaits();
  });

  afterEach(stopSkippingWaits);

  it.each([
    [
      "a Game's page",
      `/games/${gameId}`,
      "The Game didn't load. Reload the page.",
    ],
    ["the landing page", "/", "The Board didn't load. Reload the page."],
    ["the lesson", "/learn", "The lesson didn't load. Reload the page."],
  ])("%s says to reload the page", async (_name, path, message) => {
    await openPage(path, playerId);

    await expect.element(page.getByText(message)).toBeVisible();
  });
});
