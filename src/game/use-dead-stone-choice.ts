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
 * Every Stone that the candidates awaiting an answer bring with them. No
 * proposal can follow a Dispute, so while an answer is due, every candidate in
 * the Game awaits it. Asks the engine only when there are candidates, since
 * each question replays the whole Game.
 */
export function stonesAwaitingAnswer(
  engine: Engine,
  game: GameRecord,
): Point[] {
  const candidates = game.moves.flatMap((move) =>
    "candidates" in move ? (move.candidates ?? []) : [],
  );
  if (candidates.length === 0 || engine.dueMove(game) !== "answer") return [];
  return candidates.flatMap((candidate) =>
    engine.connectedStones(game, candidate).map((stone) => stone.point),
  );
}
