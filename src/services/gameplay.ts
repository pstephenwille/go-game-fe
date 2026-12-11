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

export interface Pass {
  type: "pass";
  moveNumber: number;
  color: Color;
}

export interface Resignation {
  type: "resignation";
  moveNumber: number;
  color: Color;
}

export type Move = Placement | Pass | Resignation;

type MoveEvent =
  | { type: "StonePlaced"; placement: Placement }
  | { type: "PlayerPassed"; pass: Pass }
  | { type: "PlayerResigned"; resignation: Resignation };

function moveIn(event: MoveEvent): Move {
  switch (event.type) {
    case "StonePlaced":
      return event.placement;
    case "PlayerPassed":
      return event.pass;
    case "PlayerResigned":
      return event.resignation;
  }
}

export interface GameRecord {
  gameId: string;
  blackPlayerId: string;
  whitePlayerId: string;
  boardSize: number;
  moves: Move[];
}

export interface PlayedGame {
  game: GameRecord;
  lastPlayedAt: string;
}

export interface NotificationSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export interface Connection {
  closed: Promise<void>;
  close(): void;
}

export interface Gameplay {
  readGames(): Promise<PlayedGame[]>;
  readGame(gameId: string): Promise<GameRecord>;
  placeStone(
    gameId: string,
    moveNumber: number,
    point: Point,
  ): Promise<Placement>;
  pass(gameId: string, moveNumber: number): Promise<Pass>;
  resign(gameId: string, moveNumber: number): Promise<Resignation>;
  turnOnNotifications(subscription: NotificationSubscription): Promise<void>;
  turnOffNotifications(endpoint: string): Promise<void>;
  connect(gameId: string, onMove: (move: Move) => void): Promise<Connection>;
}

export function createGameplay(
  send: SendRequest,
  websocketUrl: string,
  identityToken: () => Promise<string>,
): Gameplay {
  return {
    async readGames() {
      const reply = await send("GET", "/games");
      return (reply as { games: PlayedGame[] }).games;
    },

    readGame: (gameId) =>
      send("GET", `/games/${gameId}`) as Promise<GameRecord>,

    placeStone: (gameId, moveNumber, point) =>
      send("POST", `/games/${gameId}/placements`, {
        moveNumber,
        point,
      }) as Promise<Placement>,

    pass: (gameId, moveNumber) =>
      send("POST", `/games/${gameId}/passes`, { moveNumber }) as Promise<Pass>,

    resign: (gameId, moveNumber) =>
      send("POST", `/games/${gameId}/resignations`, {
        moveNumber,
      }) as Promise<Resignation>,

    async turnOnNotifications(subscription) {
      await send("PUT", "/notification-subscription", subscription);
    },

    async turnOffNotifications(endpoint) {
      const query = new URLSearchParams({ endpoint });
      await send("DELETE", `/notification-subscription?${query}`);
    },

    async connect(gameId, onMove) {
      const token = await identityToken();
      const query = new URLSearchParams({ gameId, token });
      const socket = new WebSocket(`${websocketUrl}?${query}`);
      socket.addEventListener("message", ({ data }) => {
        onMove(moveIn(JSON.parse(data)));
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
