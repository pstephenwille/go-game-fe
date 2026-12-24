import { usePlayer } from "../profile/use-player.ts";
import type { GameRecord } from "../services/gameplay.ts";
import { useServices } from "../services/services.ts";

/** What to call the opponent, and what to call them at the start of a sentence. */
export interface Opponent {
  name: string;
  nameAtStart: string;
}

const UNNAMED: Opponent = { name: "your friend", nameAtStart: "Your friend" };

export function useOpponent(game: GameRecord): Opponent {
  const { playerId } = useServices();
  const opponentId =
    playerId === game.blackPlayerId ? game.whitePlayerId : game.blackPlayerId;
  return useOpponentWithId(opponentId);
}

/** Stands in for a name that can't be read, because a Game doesn't need Players. */
export function useOpponentWithId(opponentId: string): Opponent {
  const name = usePlayer(opponentId).data?.playerName;
  return name ? { name, nameAtStart: name } : UNNAMED;
}
