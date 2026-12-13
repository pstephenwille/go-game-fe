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

export interface DeadStoneProposal {
  type: "dead-stone-proposal";
  moveNumber: number;
  color: Color;
  candidates: Point[];
}

export interface Acceptance {
  type: "acceptance";
  moveNumber: number;
  color: Color;
}

export interface Dispute {
  type: "dispute";
  moveNumber: number;
  color: Color;
}

export type Move =
  | Placement
  | Pass
  | Resignation
  | DeadStoneProposal
  | Acceptance
  | Dispute;

type MoveEvent =
  | { type: "StonePlaced"; placement: Placement }
  | { type: "PlayerPassed"; pass: Pass }
  | { type: "PlayerResigned"; resignation: Resignation }
  | { type: "DeadStonesProposed"; proposal: DeadStoneProposal }
  | { type: "ProposalAccepted"; acceptance: Acceptance }
  | { type: "ProposalDisputed"; dispute: Dispute };

function moveIn(event: MoveEvent): Move {
  switch (event.type) {
    case "StonePlaced":
      return event.placement;
    case "PlayerPassed":
      return event.pass;
    case "PlayerResigned":
      return event.resignation;
    case "DeadStonesProposed":
      return event.proposal;
    case "ProposalAccepted":
      return event.acceptance;
    case "ProposalDisputed":
      return event.dispute;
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
  proposeDeadStones(
    gameId: string,
    moveNumber: number,
    candidates: Point[],
  ): Promise<DeadStoneProposal>;
  accept(gameId: string, moveNumber: number): Promise<Acceptance>;
  dispute(gameId: string, moveNumber: number): Promise<Dispute>;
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

    proposeDeadStones: (gameId, moveNumber, candidates) =>
      send("POST", `/games/${gameId}/dead-stone-proposals`, {
        moveNumber,
        candidates,
      }) as Promise<DeadStoneProposal>,

    accept: (gameId, moveNumber) =>
      send("POST", `/games/${gameId}/acceptances`, {
        moveNumber,
      }) as Promise<Acceptance>,

    dispute: (gameId, moveNumber) =>
      send("POST", `/games/${gameId}/disputes`, {
        moveNumber,
      }) as Promise<Dispute>,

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
