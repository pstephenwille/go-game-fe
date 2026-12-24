import type {
  Engine,
  GameRecord,
  Move,
  Point,
} from "@pstephenwille/go-game-engine";
import { useState } from "react";
import { MOVE_PROBLEMS } from "../game/move-problems.ts";
import { useDeadStoneChoice } from "../game/use-dead-stone-choice.ts";
import type { SavedPractice } from "./saved-practice.ts";

/** The AGA's official size, the same as a new Challenge. */
const BOARD_SIZE = 19;

export function usePracticeBoard(engine: Engine, savedPractice: SavedPractice) {
  const [moves, setMoves] = useState(() =>
    savedPractice.read(engine, BOARD_SIZE),
  );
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

  function addMoves(...added: Move[]) {
    const nextMoves = [...moves, ...added];
    setMoves(nextMoves);
    savedPractice.save(nextMoves);
  }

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
    addMoves({ type: "placement", point });
  }

  function pass() {
    setNotice(undefined);
    addMoves({ type: "pass" });
  }

  /** One visitor plays both sides, so they propose and accept at once. */
  function scoreGame() {
    setNotice(undefined);
    addMoves(
      { type: "dead-stone-proposal", candidates: deadStoneChoice.chosen },
      { type: "acceptance" },
    );
  }

  function startOver() {
    setNotice(undefined);
    setMoves([]);
    savedPractice.clear();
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
