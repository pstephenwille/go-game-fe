import type { Engine } from "@pstephenwille/go-game-engine";
import type { GameRecord, Move, Point } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";

const SGF_COLORS: Record<Color, string> = { black: "B", white: "W" };
const COLUMN_AND_ROW_LETTERS = "abcdefghijklmnopqrs";

export interface PlayerNames {
  black?: string;
  white?: string;
}

export function dateStarted({ startedAt }: GameRecord): string {
  return startedAt.slice(0, "YYYY-MM-DD".length);
}

function writePoint({ column, row }: Point): string {
  return [column, row]
    .map((line) => COLUMN_AND_ROW_LETTERS.charAt(line - 1))
    .join("");
}

/** SGF has no Move for proposing or answering Dead Stones, so those are left out. */
function writeMove(move: Move): string | undefined {
  const color = SGF_COLORS[move.color];
  if (move.type === "placement") return `;${color}[${writePoint(move.point)}]`;
  if (move.type === "pass") return `;${color}[]`;
  return undefined;
}

function writeResult(engine: Engine, game: GameRecord): string {
  const gameEnd = engine.gameEnd(game);
  if (gameEnd?.reason === "resignation") {
    return gameEnd.resignedColor === "black" ? "W+R" : "B+R";
  }
  const { winner, margin } = engine.score(game);
  return `${SGF_COLORS[winner]}+${margin}`;
}

/**
 * Writes an ended Game in SGF FF[4], the file format other Go tools read.
 * Nothing is escaped, because Player Names hold only letters, numbers and
 * periods.
 */
export function writeSgf(
  engine: Engine,
  game: GameRecord,
  playerNames: PlayerNames,
): string {
  const properties = [
    "GM[1]FF[4]CA[UTF-8]",
    `SZ[${game.boardSize}]`,
    `KM[${engine.score(game).komi}]`,
    "RU[AGA]",
    `DT[${dateStarted(game)}]`,
    `RE[${writeResult(engine, game)}]`,
    playerNames.black && `PB[${playerNames.black}]`,
    playerNames.white && `PW[${playerNames.white}]`,
  ];
  const root = `;${properties.filter(Boolean).join("")}`;
  const moves = game.moves.flatMap((move) => writeMove(move) ?? []);
  return `(${[root, ...moves].join("\n")})\n`;
}
