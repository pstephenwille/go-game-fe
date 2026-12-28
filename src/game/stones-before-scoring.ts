import type {
  Engine,
  GameRecord,
  Score,
  Stone,
} from "@pstephenwille/go-game-engine";

/**
 * The score lists only the Points of the Dead Stones, and the last Acceptance
 * removed them, so the Board before it shows their Colors.
 */
export function stonesBeforeScoring(
  engine: Engine,
  game: GameRecord,
  score: Score | undefined,
): Stone[] {
  if (!score) return [];
  return engine.stonesOnBoard({ ...game, moves: game.moves.slice(0, -1) });
}
