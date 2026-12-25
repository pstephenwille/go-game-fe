import { beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { FakeServices } from "./support/fake-services.ts";
import { openPage } from "./support/open-page.tsx";

const gameId = crypto.randomUUID();
const adaPlaysBlack = crypto.randomUUID();
const alanPlaysWhite = crypto.randomUUID();
const gamePath = `/games/${gameId}`;
const STARTED_AT = "2026-12-22T09:00:00.000Z";
const MADE_AT = "2026-12-22T09:00:30.000Z";

type Color = "black" | "white";
type MoveDetails = [color: Color, type: string, details?: object];

const blackPlacesTopLeft: MoveDetails = [
  "black",
  "placement",
  { point: { column: 1, row: 1 } },
];
const whitePlacesRightOfCenter: MoveDetails = [
  "white",
  "placement",
  { point: { column: 7, row: 5 } },
];
const blackPasses: MoveDetails = ["black", "pass"];
const whitePasses: MoveDetails = ["white", "pass"];
const blackProposesNoDeadStones: MoveDetails = [
  "black",
  "dead-stone-proposal",
  { candidates: [] },
];
const whiteAccepts: MoveDetails = ["white", "acceptance"];
const whiteDisputes: MoveDetails = ["white", "dispute"];

const bothPassAndAgree = [
  blackPasses,
  whitePasses,
  blackProposesNoDeadStones,
  whiteAccepts,
];

let services: FakeServices;

function setGame(moves: MoveDetails[], boardSize = 9): void {
  services.answer(`GET ${gamePath}`, {
    status: 200,
    body: {
      gameId,
      blackPlayerId: adaPlaysBlack,
      whitePlayerId: alanPlaysWhite,
      boardSize,
      startedAt: STARTED_AT,
      moves: moves.map(([color, type, details], index) => ({
        type,
        color,
        moveNumber: index + 1,
        madeAt: MADE_AT,
        ...details,
      })),
    },
  });
}

function setPlayer(playerId: string, playerName?: string): void {
  services.answer(`GET /players/${playerId}`, {
    status: 200,
    body: { playerId, playerName },
  });
}

const downloadButton = () => page.getByRole("button", { name: "Download SGF" });

async function download(): Promise<{ fileName: string; content: string }> {
  const createUrl = vi.spyOn(URL, "createObjectURL");
  let fileName = "";
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
    function saveNothing(this: HTMLAnchorElement) {
      fileName = this.download;
    },
  );
  await downloadButton().click();
  const file = createUrl.mock.calls[0]?.[0] as Blob;
  vi.restoreAllMocks();
  return { fileName, content: await file.text() };
}

beforeEach(() => {
  services = new FakeServices();
  setPlayer(adaPlaysBlack, "Ada.Lovelace");
  setPlayer(alanPlaysWhite, "Alan.Turing");
  services.answer(`GET ${gamePath}/rematch`, { status: 200, body: {} });
});

describe("Download SGF on an ended Game's page", () => {
  it("saves the Players, date, Board Size, Komi, rules, result, Placements and Passes", async () => {
    setGame([
      blackPlacesTopLeft,
      whitePlacesRightOfCenter,
      ...bothPassAndAgree,
    ]);
    await openPage(gamePath, adaPlaysBlack);
    await expect
      .element(page.getByText("Alan.Turing won by 7.5 points."))
      .toBeVisible();

    const { fileName, content } = await download();

    expect(fileName).toBe("go-game-2026-12-22.sgf");
    expect(content).toBe(
      [
        "(;GM[1]FF[4]CA[UTF-8]SZ[9]KM[7.5]RU[AGA]DT[2026-12-22]RE[W+7.5]PB[Ada.Lovelace]PW[Alan.Turing]",
        ";B[aa]",
        ";W[ge]",
        ";B[]",
        ";W[])",
        "",
      ].join("\n"),
    );
  });

  it("gives the Opponent the same file", async () => {
    setGame([
      blackPlacesTopLeft,
      whitePlacesRightOfCenter,
      ...bothPassAndAgree,
    ]);
    await openPage(gamePath, alanPlaysWhite);

    const { content } = await download();

    expect(content).toContain("PB[Ada.Lovelace]PW[Alan.Turing]");
  });

  it.each<[Color, string, MoveDetails[]]>([
    ["black", "W+R", [["black", "resignation"]]],
    ["white", "B+R", [blackPlacesTopLeft, ["white", "resignation"]]],
  ])(
    "is offered after %s resigns, with the result %s",
    async (_color, result, moves) => {
      setGame(moves);
      await openPage(gamePath, adaPlaysBlack);

      const { content } = await download();

      expect(content).toContain(`RE[${result}]`);
    },
  );

  it("leaves out Dead Stone Proposals and Disputes, which SGF has no Moves for", async () => {
    setGame([
      blackPasses,
      whitePasses,
      blackProposesNoDeadStones,
      whiteDisputes,
      blackPlacesTopLeft,
      whitePlacesRightOfCenter,
      blackPasses,
      whitePasses,
    ]);
    await openPage(gamePath, adaPlaysBlack);

    const { content } = await download();

    expect(content.split("\n").slice(1)).toEqual([
      ";B[]",
      ";W[]",
      ";B[aa]",
      ";W[ge]",
      ";B[]",
      ";W[])",
      "",
    ]);
  });

  it("names the last Point of a 19×19 Board ss", async () => {
    setGame(
      [
        ["black", "placement", { point: { column: 19, row: 19 } }],
        ["white", "resignation"],
      ],
      19,
    );
    await openPage(gamePath, adaPlaysBlack);

    const { content } = await download();

    expect(content).toContain("SZ[19]");
    expect(content).toContain(";B[ss]");
  });

  it("leaves out the name of a Player who has none", async () => {
    setPlayer(alanPlaysWhite);
    setGame([["black", "resignation"]]);
    await openPage(gamePath, adaPlaysBlack);

    const { content } = await download();

    expect(content).toContain("PB[Ada.Lovelace]");
    expect(content).not.toContain("PW");
  });

  it("saves the whole Game while the Player looks at an earlier Move", async () => {
    setGame([
      blackPlacesTopLeft,
      whitePlacesRightOfCenter,
      ...bothPassAndAgree,
    ]);
    await openPage(gamePath, adaPlaysBlack);
    await page.getByRole("button", { name: "First", exact: true }).click();

    const { content } = await download();

    expect(content).toContain(";W[ge]");
  });
});

describe("On a Game's page, while the Game is in progress", () => {
  it("Download SGF isn't offered", async () => {
    setGame([blackPlacesTopLeft]);
    await openPage(gamePath, alanPlaysWhite);
    await expect.element(page.getByText("It's your turn.")).toBeVisible();

    await expect.element(downloadButton()).not.toBeInTheDocument();
  });
});
