import type { SendRequest } from "./request.ts";

export type Color = "black" | "white";

export type BoardSize = 9 | 13 | 19;

export interface PendingChallenge {
  challengeId: string;
  status: "pending";
  boardSize: BoardSize;
  creatorPlayerId: string;
  createdAt: string;
}

export interface AcceptedChallenge {
  challengeId: string;
  status: "accepted";
  boardSize: BoardSize;
  gameId: string;
  color: Color;
}

export type Challenge = PendingChallenge | AcceptedChallenge;

export interface Player {
  playerId: string;
  playerName?: string;
}

export interface Players {
  createChallenge(boardSize: BoardSize): Promise<Challenge>;
  readChallenge(challengeId: string): Promise<Challenge>;
  listPendingChallenges(): Promise<PendingChallenge[]>;
  cancelChallenge(challengeId: string): Promise<void>;
  acceptChallenge(challengeId: string): Promise<AcceptedChallenge>;
  readPlayer(playerId: string): Promise<Player>;
  choosePlayerName(playerName: string): Promise<Player>;
}

export function createPlayers(send: SendRequest): Players {
  return {
    createChallenge: (boardSize) =>
      send("POST", "/challenges", { boardSize }) as Promise<Challenge>,
    readChallenge: (challengeId) =>
      send("GET", `/challenges/${challengeId}`) as Promise<Challenge>,
    listPendingChallenges: async () => {
      const { challenges } = (await send("GET", "/challenges")) as {
        challenges: PendingChallenge[];
      };
      return challenges;
    },
    cancelChallenge: async (challengeId) => {
      await send("DELETE", `/challenges/${challengeId}`);
    },
    acceptChallenge: (challengeId) =>
      send(
        "POST",
        `/challenges/${challengeId}/acceptance`,
      ) as Promise<AcceptedChallenge>,
    readPlayer: (playerId) =>
      send("GET", `/players/${playerId}`) as Promise<Player>,
    choosePlayerName: (playerName) =>
      send("PUT", "/player-name", { playerName }) as Promise<Player>,
  };
}
