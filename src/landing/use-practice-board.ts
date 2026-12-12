import type {
  Engine,
  GameRecord,
  Move,
  Point,
} from "@pstephenwille/go-game-engine";
import { useState } from "react";
import { PLACEMENT_PROBLEMS } from "../game/placement-problems.ts";

/** The AGA's official size, the same as a new Challenge. */
const BOARD_SIZE = 19;

export function usePracticeBoard(engine: Engine) {
  const [moves, setMoves] = useState<Move[]>([]);
  const [notice, setNotice] = useState<string>();
  const record: GameRecord = { boardSize: BOARD_SIZE, moves };
  const hasEnded = engine.gameEnd(record) !== undefined;
  const score = hasEnded ? engine.score(record) : undefined;

  function placeStone(point: Point) {
    if (hasEnded) return;
    const problem = engine.checkPlacement(record, point);
    setNotice(problem && PLACEMENT_PROBLEMS[problem]);
    if (problem) return;
    setMoves([...moves, { type: "placement", point }]);
  }

  function pass() {
    setNotice(undefined);
    setMoves([...moves, { type: "pass" }]);
  }

  function startOver() {
    setNotice(undefined);
    setMoves([]);
  }

  return { record, notice, score, placeStone, pass, startOver };
}
