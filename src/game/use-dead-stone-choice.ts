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

/** Black marks Stones in a Dead Stone Proposal, White in its Acceptance. */
export type MarkingMove = "dead-stone-proposal" | "acceptance";

function isSamePoint(left: Point, right: Point): boolean {
  return left.column === right.column && left.row === right.row;
}

/**
 * The Stones a Player has marked dead but not yet sent. A choice made
 * before the latest Move no longer applies, so it is dropped.
 */
export function useDeadStoneChoice(
  engine: Engine,
  game: GameRecord,
  markingMove: MarkingMove,
) {
  const [choice, setChoice] = useState<Choice>();
  const moveCount = game.moves.length;
  const chosen = choice?.moveCount === moveCount ? choice.points : [];

  /** Marks or clears the Stone and every Stone connected to it. */
  function toggle(point: Point): MoveProblem | undefined {
    const problem = engine.checkMove(game, {
      type: markingMove,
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

/**
 * Every Stone the candidates awaiting an answer bring with them: Black's
 * proposal, and White's own candidates when its Acceptance carries some.
 * Asks the engine only after a Move that can await one, since each question
 * replays the whole Game.
 */
export function stonesAwaitingAnswer(
  engine: Engine,
  game: GameRecord,
): Point[] {
  const [lastMove, moveBefore] = game.moves.slice(-2).reverse();
  const canAwaitAnswer =
    lastMove?.type === "dead-stone-proposal" || lastMove?.type === "acceptance";
  if (!canAwaitAnswer || engine.dueMove(game) !== "answer") return [];
  const awaiting =
    lastMove?.type === "acceptance" &&
    moveBefore?.type === "dead-stone-proposal"
      ? [...moveBefore.candidates, ...(lastMove.candidates ?? [])]
      : lastMove?.type === "dead-stone-proposal"
        ? lastMove.candidates
        : [];
  return awaiting.flatMap((candidate) =>
    engine.connectedStones(game, candidate).map((stone) => stone.point),
  );
}
