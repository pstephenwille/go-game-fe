import type { GameRecord, Score } from "@pstephenwille/go-game-engine";
import { COLOR_NAMES } from "../game/color-names.ts";
import { colorToMove } from "../game/describe-game.ts";

export function describePractice(
  record: GameRecord,
  score: Score | undefined,
  isChoosingDeadStones: boolean,
): string {
  if (score) {
    return `${COLOR_NAMES[score.winner]} won by ${score.margin} points.`;
  }
  if (isChoosingDeadStones) {
    return "Both sides passed. Choose the White Stones that are dead, then score the Game.";
  }
  const color = colorToMove(record);
  const turn = `${COLOR_NAMES[color]}'s turn.`;
  if (record.moves.at(-1)?.type !== "pass") return turn;
  const passedColor = color === "black" ? "white" : "black";
  return `${COLOR_NAMES[passedColor]} passed. ${turn}`;
}
