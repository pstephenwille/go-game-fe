import type { Color } from "./players.ts";
import type { SendRequest } from "./request.ts";

export interface Point {
  column: number;
  row: number;
}

export interface Placement {
  type: "placement";
  moveNumber: number;
  color: Color;
  point: Point;
}

export interface GameRecord {
  gameId: string;
  blackPlayerId: string;
  whitePlayerId: string;
  boardSize: number;
  moves: Placement[];
}

export interface Connection {
  closed: Promise<void>;
  close(): void;
}

export interface Gameplay {
  readGame(gameId: string): Promise<GameRecord>;
  placeStone(
    gameId: string,
    moveNumber: number,
    point: Point,
  ): Promise<Placement>;
  connect(
    gameId: string,
    onStone: (placement: Placement) => void,
  ): Promise<Connection>;
}

export function createGameplay(
  send: SendRequest,
  websocketUrl: string,
  identityToken: () => Promise<string>,
): Gameplay {
  return {
    readGame: (gameId) =>
      send("GET", `/games/${gameId}`) as Promise<GameRecord>,

    placeStone: (gameId, moveNumber, point) =>
      send("POST", `/games/${gameId}/placements`, {
        moveNumber,
        point,
      }) as Promise<Placement>,

    async connect(gameId, onStone) {
      const token = await identityToken();
      const query = new URLSearchParams({ gameId, token });
      const socket = new WebSocket(`${websocketUrl}?${query}`);
      socket.addEventListener("message", ({ data }) => {
        const { placement }: { placement: Placement } = JSON.parse(data);
        onStone(placement);
      });
      const closed = new Promise<void>((resolve) => {
        socket.addEventListener("close", () => resolve());
      });
      await new Promise<void>((resolve, reject) => {
        socket.addEventListener("open", () => resolve());
        socket.addEventListener("close", () =>
          reject(new Error("The connection was refused")),
        );
      });
      return { closed, close: () => socket.close() };
    },
  };
}
