import type { SendRequest } from "./request.ts";

export type Color = "black" | "white";

export interface PendingChallenge {
  challengeId: string;
  status: "pending";
}

export interface AcceptedChallenge {
  challengeId: string;
  status: "accepted";
  gameId: string;
  color: Color;
}

export type Challenge = PendingChallenge | AcceptedChallenge;

export interface Players {
  createChallenge(): Promise<Challenge>;
  readChallenge(challengeId: string): Promise<Challenge>;
  acceptChallenge(challengeId: string): Promise<AcceptedChallenge>;
}

export function createPlayers(send: SendRequest): Players {
  return {
    createChallenge: () => send("POST", "/challenges") as Promise<Challenge>,
    readChallenge: (challengeId) =>
      send("GET", `/challenges/${challengeId}`) as Promise<Challenge>,
    acceptChallenge: (challengeId) =>
      send(
        "POST",
        `/challenges/${challengeId}/acceptance`,
      ) as Promise<AcceptedChallenge>,
  };
}
