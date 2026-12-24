import type { Standing } from "../game/standing.ts";
import type { PlayedGame } from "../services/gameplay.ts";

export interface GameWithStanding extends PlayedGame {
  standing: Standing;
}

function rank({ isMyTurn, gameEnd }: Standing): number {
  if (isMyTurn) return 0;
  return gameEnd ? 2 : 1;
}

/** The Player's turns, then the opponents', then finished Games, newest first. */
export function inOrder(games: GameWithStanding[]): GameWithStanding[] {
  return games.toSorted(
    (left, right) =>
      rank(left.standing) - rank(right.standing) ||
      Date.parse(right.lastPlayedAt) - Date.parse(left.lastPlayedAt),
  );
}
