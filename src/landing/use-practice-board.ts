import type {
  Engine,
  GameRecord,
  Move,
  Point,
} from "@pstephenwille/go-game-engine";
import { useState } from "react";
import { MOVE_PROBLEMS } from "../game/move-problems.ts";
import { useDeadStoneChoice } from "../game/use-dead-stone-choice.ts";

/** The AGA's official size, the same as a new Challenge. */
const BOARD_SIZE = 19;

export function usePracticeBoard(engine: Engine) {
  const [moves, setMoves] = useState<Move[]>([]);
  const [notice, setNotice] = useState<string>();
  const record: GameRecord = { boardSize: BOARD_SIZE, moves };
  const hasEnded = engine.gameEnd(record) !== undefined;
  const score = hasEnded ? engine.score(record) : undefined;
  const isChoosingDeadStones = engine.dueMove(record) === "dead-stone-proposal";
  const deadStoneChoice = useDeadStoneChoice(
    engine,
    record,
    "dead-stone-proposal",
  );

  function choose(point: Point) {
    if (hasEnded) return;
    if (isChoosingDeadStones) {
      const problem = deadStoneChoice.toggle(point);
      setNotice(problem && MOVE_PROBLEMS[problem]);
      return;
    }
    const problem = engine.checkMove(record, { type: "placement", point });
    setNotice(problem && MOVE_PROBLEMS[problem]);
    if (problem) return;
    setMoves([...moves, { type: "placement", point }]);
  }

  function pass() {
    setNotice(undefined);
    setMoves([...moves, { type: "pass" }]);
  }

  /** One visitor plays both sides, so they propose and accept at once. */
  function scoreGame() {
    setNotice(undefined);
    setMoves([
      ...moves,
      { type: "dead-stone-proposal", candidates: deadStoneChoice.chosen },
      { type: "acceptance" },
    ]);
  }

  function startOver() {
    setNotice(undefined);
    setMoves([]);
  }

  return {
    record,
    notice,
    score,
    isChoosingDeadStones,
    markedDead: isChoosingDeadStones ? deadStoneChoice.chosen : [],
    choose,
    pass,
    scoreGame,
    startOver,
  };
}
