import type { Standing } from "../game/standing.ts";
import type { PlayedGame } from "../services/gameplay.ts";

export interface GameWithStanding extends PlayedGame {
  standing: Standing;
}

function byMostRecentlyPlayed(
  left: GameWithStanding,
  right: GameWithStanding,
): number {
  return Date.parse(right.lastPlayedAt) - Date.parse(left.lastPlayedAt);
}

/** The Player's Turns, then their Opponents', most recently played first. */
export function gamesInProgress(games: GameWithStanding[]): GameWithStanding[] {
  return games
    .filter(({ standing }) => !standing.gameEnd)
    .toSorted(
      (left, right) =>
        Number(right.standing.isMyTurn) - Number(left.standing.isMyTurn) ||
        byMostRecentlyPlayed(left, right),
    );
}

/** The Games that have ended, most recently played first. */
export function gameHistory(games: GameWithStanding[]): GameWithStanding[] {
  return games
    .filter(({ standing }) => standing.gameEnd)
    .toSorted(byMostRecentlyPlayed);
}
