import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const adaId = crypto.randomUUID();
const graceId = crypto.randomUUID();
const alanId = crypto.randomUUID();
const gameWithGrace = crypto.randomUUID();
const gameWithAlan = crypto.randomUUID();

const adasOfferToGrace = {
  status: "pending",
  endedGameId: gameWithGrace,
  boardSize: 19,
  creatorPlayerId: adaId,
  opponentPlayerId: graceId,
  createdAt: "2026-12-24T09:00:00.000Z",
};
const alansOfferToAda = {
  status: "pending",
  endedGameId: gameWithAlan,
  boardSize: 9,
  creatorPlayerId: alanId,
  opponentPlayerId: adaId,
  createdAt: "2026-12-24T15:30:00.000Z",
};

let services: FakeServices;

const heading = () => page.getByRole("heading", { name: "Rematches" });
const waitingRematches = () =>
  page.getByRole("list", { name: "Rematches" }).getByRole("listitem");

function setWaitingRematches(...rematches: object[]): void {
  services.answer("GET /rematches", { status: 200, body: { rematches } });
}

beforeEach(() => {
  services = new FakeServices();
  for (const [playerId, playerName] of [
    [adaId, "Ada.Lovelace"],
    [graceId, "Grace.Hopper"],
    [alanId, "Alan.Turing"],
  ]) {
    services.answer(`GET /players/${playerId}`, {
      status: 200,
      body: { playerId, playerName },
    });
  }
});

describe("Ada offered Grace a Rematch, and Alan offered Ada one. Ada's Your Games", () => {
  beforeEach(() => setWaitingRematches(alansOfferToAda, adasOfferToGrace));

  it("shows who is waiting for whom, on which Board Size and since when", async () => {
    await openPage("/games", adaId);

    const alans = waitingRematches().nth(0);
    await expect
      .element(alans.getByText("Alan.Turing offers you a Rematch."))
      .toBeVisible();
    await expect.element(alans.getByText("9×9")).toBeVisible();
    await expect
      .element(alans.getByText("Offered Dec 24, 2026, 3:30 PM"))
      .toBeVisible();
    const adas = waitingRematches().nth(1);
    await expect
      .element(
        adas.getByText("Waiting for Grace.Hopper to answer your Rematch."),
      )
      .toBeVisible();
    await expect.element(adas.getByText("19×19")).toBeVisible();
  });

  it("opens the ended Game, where Ada can answer, when Ada chooses an offer", async () => {
    services.answer(
      `GET /games/${gameWithAlan}`,
      problem(404, "game-not-found"),
    );
    const opened = await openPage("/games", adaId);

    await waitingRematches().nth(0).getByRole("link").click();

    await expect.poll(() => opened.path()).toBe(`/games/${gameWithAlan}`);
  });
});

describe("When no Rematch is waiting, Your Games", () => {
  it("doesn't mention Rematches", async () => {
    await openPage("/games", adaId);

    await expect
      .element(page.getByText("You have no Games in progress."))
      .toBeVisible();
    await expect.element(heading()).not.toBeInTheDocument();
  });
});

describe("When waiting Rematches can't be read, Your Games", () => {
  it("says to reload the page, and still shows the Games", async () => {
    services.answer("GET /rematches", problem(401, "unauthenticated"));

    await openPage("/games", adaId);

    await expect
      .element(page.getByText("Your Rematches didn't load. Reload the page."))
      .toBeVisible();
    await expect
      .element(page.getByText("You have no Games in progress."))
      .toBeVisible();
  });
});
