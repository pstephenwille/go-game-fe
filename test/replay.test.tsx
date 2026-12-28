import "../src/styles.css";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";
import { page, userEvent } from "vitest/browser";
import { point } from "./support/board.ts";
import { FakeServices } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const gameId = crypto.randomUUID();
const adaPlaysBlack = crypto.randomUUID();
const alanPlaysWhite = crypto.randomUUID();
const gamePath = `/games/${gameId}`;
/** Whichever of these the computer has is wider than most system fonts. */
const WIDE_FONTS = "Verdana, 'DejaVu Sans', sans-serif";
const MADE_AT = "2026-12-22T09:00:30.000Z";

const blackTakesTheFirstLiberty = {
  type: "placement",
  moveNumber: 1,
  color: "black",
  point: { column: 2, row: 1 },
  madeAt: MADE_AT,
};
const whitePlaysInTheCorner = {
  type: "placement",
  moveNumber: 2,
  color: "white",
  point: { column: 1, row: 1 },
  madeAt: MADE_AT,
};
const blackCapturesTheCorner = {
  type: "placement",
  moveNumber: 3,
  color: "black",
  point: { column: 1, row: 2 },
  madeAt: MADE_AT,
};
const whitePasses = {
  type: "pass",
  moveNumber: 4,
  color: "white",
  madeAt: MADE_AT,
};
const blackPlacesInTheCenter = {
  type: "placement",
  moveNumber: 5,
  color: "black",
  point: { column: 5, row: 5 },
  madeAt: MADE_AT,
};

const gameWithACapture = [
  blackTakesTheFirstLiberty,
  whitePlaysInTheCorner,
  blackCapturesTheCorner,
];

const whitePlacesBlackPassesWhitePasses = [
  blackTakesTheFirstLiberty,
  { ...whitePlaysInTheCorner, point: { column: 9, row: 9 } },
  { ...whitePasses, moveNumber: 3, color: "black" },
  whitePasses,
];
const blackProposesWhitesStone = {
  type: "dead-stone-proposal",
  moveNumber: 5,
  color: "black",
  candidates: [{ column: 9, row: 9 }],
  madeAt: MADE_AT,
};
const whiteAccepts = {
  type: "acceptance",
  moveNumber: 6,
  color: "white",
  madeAt: MADE_AT,
};
const gameEndedByAcceptance = [
  ...whitePlacesBlackPassesWhitePasses,
  blackProposesWhitesStone,
  whiteAccepts,
];

let services: FakeServices;

function setGame(...moves: object[]): void {
  services.answer(`GET ${gamePath}`, {
    status: 200,
    body: {
      gameId,
      blackPlayerId: adaPlaysBlack,
      whitePlayerId: alanPlaysWhite,
      boardSize: 9,
      startedAt: MADE_AT,
      moves,
    },
  });
}

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const stones = () => page.getByRole("button", { name: /(black|white) stone/ });

async function press(name: string): Promise<void> {
  await button(name).click();
}

async function expectText(text: string): Promise<void> {
  await expect.element(page.getByText(text, { exact: true })).toBeVisible();
}

async function expectNoText(text: string): Promise<void> {
  await expect
    .element(page.getByText(text, { exact: true }))
    .not.toBeInTheDocument();
}

beforeEach(async () => {
  services = new FakeServices();
  services.answer(`GET /players/${adaPlaysBlack}`, {
    status: 200,
    body: { playerId: adaPlaysBlack, playerName: "Ada.Lovelace" },
  });
  services.answer(`GET /players/${alanPlaysWhite}`, {
    status: 200,
    body: { playerId: alanPlaysWhite, playerName: "Alan.Turing" },
  });
  services.answer(`GET ${gamePath}/rematch`, { status: 200, body: {} });
  await useComputerScreen();
});

describe("Replay on a Game's page, while the Game is in progress", () => {
  it("starts at the latest Move, where Forward and Latest can't be pressed", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);

    await expectText("Move 3 of 3");
    await expect.element(button("Forward")).toBeDisabled();
    await expect.element(button("Latest")).toBeDisabled();
  });

  it("Back shows the Board as it was one Move earlier, with the Stone captured since", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await expect.element(point(1, 1, "empty")).toBeVisible();

    await press("Back");

    await expectText("Move 2 of 3");
    await expect
      .element(
        page.getByRole("button", {
          name: "Column 1, row 1, white stone, last placed",
        }),
      )
      .toBeVisible();
    await expect.element(point(1, 2, "empty")).toBeVisible();
  });

  it("counts only the Stones captured up to the Move shown", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await expectText("Ada.Lovelace has captured 1 Stone.");

    await press("Back");

    await expectText("Ada.Lovelace has captured 0 Stones.");
  });

  it("First shows the Board after the first Move, where First and Back can't be pressed", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);

    await press("First");

    await expectText("Move 1 of 3");
    await expect.poll(() => stones().elements().length).toBe(1);
    await expect.element(button("First")).toBeDisabled();
    await expect.element(button("Back")).toBeDisabled();
  });

  it("Forward goes one Move later, and Latest returns to the latest Move", async () => {
    setGame(...gameWithACapture, whitePasses);
    await openPage(gamePath, alanPlaysWhite);
    await press("First");

    await press("Forward");
    await expectText("Move 2 of 4");

    await press("Latest");
    await expectText("Move 4 of 4");
  });

  it("goes back and forward with the left and right arrow keys", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await expectText("Move 3 of 3");

    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    await expectText("Move 1 of 3");

    await userEvent.keyboard("{ArrowRight}");
    await expectText("Move 2 of 3");
  });

  it("still follows the arrow keys after one of its buttons was pressed", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await press("Back");

    await userEvent.keyboard("{ArrowLeft}");

    await expectText("Move 1 of 3");
  });

  it("ignores the arrow keys while the Player types a question for Help", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await expectText("Move 3 of 3");
    await page.getByRole("button", { name: "Help Bot" }).click();
    await page.getByRole("textbox").click();

    await userEvent.keyboard("ko{ArrowLeft}");

    await expectText("Move 3 of 3");
  });

  it("says which Color passed when the Move shown is a Pass", async () => {
    setGame(...gameWithACapture, whitePasses, blackPlacesInTheCenter);
    await openPage(gamePath, alanPlaysWhite);

    await press("Back");

    await expectText("White passed.");
  });

  it("says only which Move is shown when that Move placed a Stone", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    const moveNumber = page.getByText("Move 3 of 3", { exact: true });
    await expect.element(moveNumber).toBeVisible();

    expect(moveNumber.element().parentElement?.textContent).toBe("Move 3 of 3");
  });

  it("isn't offered before the first Move", async () => {
    setGame();
    await openPage(gamePath, adaPlaysBlack);
    await expect.element(point(5, 5, "empty")).toBeVisible();

    await expect.element(button("Back")).not.toBeInTheDocument();
  });
});

describe("On a Game's page, when it's the Player's Turn and they are looking at an earlier Move", () => {
  it("they can't place a Stone, Pass or Resign, and are told to return to the latest Move", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await press("Back");

    await point(5, 5, "empty").click();

    await expectText("Go to the latest Move to make yours.");
    await expect.element(button("Pass")).not.toBeInTheDocument();
    await expect.element(button("Resign")).not.toBeInTheDocument();
    expect(services.received(`POST ${gamePath}/placements`)).toEqual([]);
  });

  it("they can Pass and Resign again once they press Latest", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await press("Back");

    await press("Latest");

    await expect.element(button("Pass")).toBeEnabled();
    await expect.element(button("Resign")).toBeEnabled();
    await expectNoText("Go to the latest Move to make yours.");
  });
});

describe("On a Game's page, when the Opponent moves while the Player is looking at an earlier Move", () => {
  beforeEach(async () => {
    setGame(...gameWithACapture, whitePasses);
    await openPage(gamePath, alanPlaysWhite);
    await press("First");
    await expectNoText("There's a new Move.");

    services.announce({
      type: "StonePlaced",
      gameId,
      placement: blackPlacesInTheCenter,
    });
  });

  it("the Board stays at the earlier Move, and the Player is told there is a new one", async () => {
    await expectText("There's a new Move.");
    await expectText("Move 1 of 5");
    await expect.element(point(5, 5, "empty")).toBeVisible();
  });

  it("Latest shows the new Move, and the message goes away", async () => {
    await press("Latest");

    await expectText("Move 5 of 5");
    await expect
      .element(
        page.getByRole("button", {
          name: "Column 5, row 5, black stone, last placed",
        }),
      )
      .toBeVisible();
    await expectNoText("There's a new Move.");
  });
});

describe("Replay on a Game's page, after the Game has ended", () => {
  it("shows no Points counted toward a Score at an earlier Move, and shows them again at the latest", async () => {
    setGame(...gameEndedByAcceptance);
    await openPage(gamePath, adaPlaysBlack);
    await expect
      .element(page.getByTestId("surrounded-mark").first())
      .toBeVisible();

    await press("First");
    await expect
      .element(page.getByTestId("surrounded-mark"))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByTestId("removed-dead-stone"))
      .not.toBeInTheDocument();

    await press("Latest");
    await expect
      .element(page.getByTestId("surrounded-mark").first())
      .toBeVisible();
  });

  it("marks Black's candidates at its Dead Stone Proposal", async () => {
    setGame(...gameEndedByAcceptance);
    await openPage(gamePath, adaPlaysBlack);

    await press("Back");

    await expectText("Black proposed the Dead Stones.");
    await expect
      .element(
        page.getByRole("button", {
          name: "Column 9, row 9, white stone, last placed, marked dead",
        }),
      )
      .toBeVisible();
  });

  it("still offers a Rematch at an earlier Move", async () => {
    setGame(...gameEndedByAcceptance);
    await openPage(gamePath, adaPlaysBlack);

    await press("First");

    await expect.element(button("Rematch")).toBeVisible();
  });

  it.each([
    ["acceptance", "White accepted the Dead Stones."],
    ["dispute", "White disputed the Dead Stones."],
    ["resignation", "White resigned."],
  ])('describes a Move of type %s as "%s"', async (type, description) => {
    setGame(...gameEndedByAcceptance.slice(0, -1), { ...whiteAccepts, type });
    await openPage(gamePath, adaPlaysBlack);

    await expectText(description);
  });
});

describe("Replay on a Game's page, on a phone", () => {
  it("fits the width of the screen", async () => {
    await usePhoneScreen();
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await press("Back");

    const { scrollWidth, clientWidth } = document.documentElement;
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});

describe("Replay on a Game's page, on a computer", () => {
  it("fits the width of the column beside the Board", async () => {
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await expect.element(button("Latest")).toBeVisible();

    const rightEdge = (element: Element) =>
      element.getBoundingClientRect().right;
    const captureCounts = page
      .getByText("Captured Stones are not part of the score.")
      .element();
    expect(rightEdge(button("Latest").element())).toBeLessThanOrEqual(
      rightEdge(captureCounts),
    );
  });

  it("keeps its four buttons on one row, each wide enough for its name, even in a wide font", async () => {
    document.body.style.fontFamily = WIDE_FONTS;
    onTestFinished(() => {
      document.body.style.fontFamily = "";
    });
    setGame(...gameWithACapture);
    await openPage(gamePath, alanPlaysWhite);
    await expect.element(button("Latest")).toBeVisible();

    const buttons = ["First", "Back", "Forward", "Latest"].map((name) =>
      button(name).element(),
    );
    const rows = new Set(
      buttons.map((element) => element.getBoundingClientRect().top),
    );
    expect(rows.size).toBe(1);
    for (const { scrollWidth, clientWidth } of buttons) {
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    }
  });
});

describe("Holding an arrow key on a Game's page", () => {
  const HOLD_DELAY = 300;
  const STEP_INTERVAL = 60;
  const thirtyPlacements = Array.from({ length: 30 }, (_, index) => ({
    type: "placement",
    moveNumber: index + 1,
    color: index % 2 === 0 ? "black" : "white",
    point: { column: (index % 9) + 1, row: Math.floor(index / 9) * 2 + 1 },
    madeAt: MADE_AT,
  }));

  function holdDown(key: string, modifiers: KeyboardEventInit = {}): void {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, ...modifiers }));
  }

  function release(key: string): void {
    window.dispatchEvent(new KeyboardEvent("keyup", { key }));
  }

  /** What the operating system sends while a key stays down. */
  function repeat(key: string): void {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, repeat: true }));
  }

  beforeEach(async () => {
    setGame(...thirtyPlacements);
    await openPage(gamePath, adaPlaysBlack);
    await expectText("Move 30 of 30");
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("steps back at a steady rate, after a short wait that tells a hold from a press", async () => {
    holdDown("ArrowLeft");
    vi.advanceTimersByTime(HOLD_DELAY + 9 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 20 of 30");
    release("ArrowLeft");
  });

  it("steps forward at the same rate with the right arrow key", async () => {
    await press("First");

    holdDown("ArrowRight");
    vi.advanceTimersByTime(HOLD_DELAY + 9 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 11 of 30");
    release("ArrowRight");
  });

  it("steps no faster for the key repeats the operating system sends", async () => {
    holdDown("ArrowLeft");
    await expectText("Move 29 of 30");
    for (let sent = 0; sent < 5; sent += 1) {
      repeat("ArrowLeft");
      await new Promise(requestAnimationFrame);
    }
    release("ArrowLeft");

    holdDown("ArrowLeft");
    release("ArrowLeft");
    vi.useRealTimers();

    await expectText("Move 28 of 30");
  });

  it("stops when the key is released", async () => {
    holdDown("ArrowLeft");
    vi.advanceTimersByTime(HOLD_DELAY + STEP_INTERVAL);
    release("ArrowLeft");
    vi.advanceTimersByTime(10 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 28 of 30");
  });

  it("stops when the Player switches to another window with the key still down", async () => {
    holdDown("ArrowLeft");
    window.dispatchEvent(new Event("blur"));
    vi.advanceTimersByTime(HOLD_DELAY + 10 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 29 of 30");
  });

  it.each<[string, KeyboardEventInit]>([
    ["Alt", { altKey: true }],
    ["Ctrl", { ctrlKey: true }],
    ["Cmd", { metaKey: true }],
    ["Shift", { shiftKey: true }],
  ])(
    "doesn't step while %s is held too, since the browser has its own use for that",
    async (_name, modifiers) => {
      holdDown("ArrowLeft", modifiers);
      release("ArrowLeft");
      holdDown("ArrowLeft");
      release("ArrowLeft");
      vi.useRealTimers();

      await expectText("Move 29 of 30");
    },
  );

  it("changes direction when the Player presses the other arrow key before releasing the first", async () => {
    holdDown("ArrowLeft");
    vi.advanceTimersByTime(HOLD_DELAY + 9 * STEP_INTERVAL);
    holdDown("ArrowRight");
    vi.advanceTimersByTime(HOLD_DELAY + 4 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 25 of 30");
    release("ArrowRight");
  });

  it("goes on when another key is released", async () => {
    holdDown("ArrowLeft");
    release("ArrowRight");
    vi.advanceTimersByTime(HOLD_DELAY + 9 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 20 of 30");
    release("ArrowLeft");
  });

  it("stops at the first Move", async () => {
    holdDown("ArrowLeft");
    vi.advanceTimersByTime(HOLD_DELAY + 50 * STEP_INTERVAL);
    release("ArrowLeft");
    vi.useRealTimers();

    await expectText("Move 1 of 30");
  });

  it("keeps stepping back when the Opponent makes a new Move", async () => {
    holdDown("ArrowLeft");
    vi.advanceTimersByTime(HOLD_DELAY + STEP_INTERVAL);
    services.announce({
      type: "StonePlaced",
      gameId,
      placement: {
        ...blackPlacesInTheCenter,
        moveNumber: 31,
        point: { column: 9, row: 9 },
      },
    });
    await expectText("Move 28 of 31");

    vi.advanceTimersByTime(3 * STEP_INTERVAL);
    vi.useRealTimers();

    await expectText("Move 25 of 31");
    release("ArrowLeft");
  });
});
