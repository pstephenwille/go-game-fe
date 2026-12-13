import type {
  Engine,
  GameRecord,
  MoveProblem,
  Point,
} from "@pstephenwille/go-game-engine";
import { useState } from "react";

interface Choice {
  moveCount: number;
  points: Point[];
}

function isSamePoint(left: Point, right: Point): boolean {
  return left.column === right.column && left.row === right.row;
}

/**
 * The Stones Black has marked dead but not yet proposed. A choice made
 * before the latest Move no longer applies, so it is dropped.
 */
export function useDeadStoneChoice(engine: Engine, game: GameRecord) {
  const [choice, setChoice] = useState<Choice>();
  const moveCount = game.moves.length;
  const chosen = choice?.moveCount === moveCount ? choice.points : [];

  /** Marks or clears the Stone and every Stone connected to it. */
  function toggle(point: Point): MoveProblem | undefined {
    const problem = engine.checkMove(game, {
      type: "dead-stone-proposal",
      candidates: [point],
    });
    if (problem) return problem;
    const group = engine
      .connectedStones(game, point)
      .map((stone) => stone.point);
    const isChosen = chosen.some((candidate) => isSamePoint(candidate, point));
    const points = isChosen
      ? chosen.filter(
          (candidate) =>
            !group.some((member) => isSamePoint(member, candidate)),
        )
      : [...chosen, ...group];
    setChoice({ moveCount, points });
    return undefined;
  }

  return { chosen, toggle };
}

/** Every Stone a recorded proposal's candidates bring with them. */
export function proposedStones(engine: Engine, game: GameRecord): Point[] {
  const lastMove = game.moves.at(-1);
  if (lastMove?.type !== "dead-stone-proposal") return [];
  return lastMove.candidates.flatMap((candidate) =>
    engine.connectedStones(game, candidate).map((stone) => stone.point),
  );
}
