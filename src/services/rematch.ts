import type { BoardSize, Color } from "./players.ts";

interface OfferedRematch {
  endedGameId: string;
  boardSize: BoardSize;
  creatorPlayerId: string;
  opponentPlayerId: string;
  createdAt: string;
}

export interface PendingRematch extends OfferedRematch {
  status: "pending";
}

export interface DeclinedRematch extends OfferedRematch {
  status: "declined";
}

export interface AcceptedRematch {
  status: "accepted";
  endedGameId: string;
  boardSize: BoardSize;
  gameId: string;
  color: Color;
}

export type Rematch = PendingRematch | DeclinedRematch | AcceptedRematch;

/** The latest Rematch offered from a Game, absent when there is none. */
export interface LatestRematch {
  rematch?: Rematch;
}
