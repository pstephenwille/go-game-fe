import type {
  Engine,
  GameRecord,
  Score,
  Stone,
} from "@pstephenwille/go-game-engine";

/**
 * The Dead Stones in their Colors. The score lists only their Points, and
 * the last Acceptance removed them, so the Board before it shows their Colors.
 */
export function removedDeadStones(
  engine: Engine,
  game: GameRecord,
  score: Score | undefined,
): Stone[] {
  if (!score || score.deadStones.length === 0) return [];
  const beforeTheLastMove = { ...game, moves: game.moves.slice(0, -1) };
  return engine
    .stonesOnBoard(beforeTheLastMove)
    .filter(({ point }) =>
      score.deadStones.some(
        (dead) => dead.column === point.column && dead.row === point.row,
      ),
    );
}
