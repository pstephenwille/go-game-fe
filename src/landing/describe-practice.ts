import type { GameRecord, Score } from "@pstephenwille/go-game-engine";
import { COLOR_NAMES } from "../game/color-names.ts";
import { colorToMove } from "../game/describe-game.ts";

export function describePractice(
  record: GameRecord,
  score: Score | undefined,
): string {
  if (score) {
    return `${COLOR_NAMES[score.winner]} won by ${score.margin} points.`;
  }
  const color = colorToMove(record);
  const turn = `${COLOR_NAMES[color]}'s turn.`;
  if (record.moves.at(-1)?.type !== "pass") return turn;
  const passedColor = color === "black" ? "white" : "black";
  return `${COLOR_NAMES[passedColor]} passed. ${turn}`;
}
