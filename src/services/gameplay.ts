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
  madeAt: string;
  point: Point;
}

export interface Pass {
  type: "pass";
  moveNumber: number;
  color: Color;
  madeAt: string;
}

export interface Resignation {
  type: "resignation";
  moveNumber: number;
  color: Color;
  madeAt: string;
}

export interface DeadStoneProposal {
  type: "dead-stone-proposal";
  moveNumber: number;
  color: Color;
  madeAt: string;
  candidates: Point[];
}

export interface Acceptance {
  type: "acceptance";
  moveNumber: number;
  color: Color;
  madeAt: string;
  /** Only on White's Acceptance of a Dead Stone Proposal: Points of Black Stones. */
  candidates?: Point[];
}

export interface Dispute {
  type: "dispute";
  moveNumber: number;
  color: Color;
  madeAt: string;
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
  | { type: "CandidatesAccepted"; acceptance: Acceptance }
  | { type: "CandidatesDisputed"; dispute: Dispute };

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
    case "CandidatesAccepted":
      return event.acceptance;
    case "CandidatesDisputed":
      return event.dispute;
  }
}

export interface GameRecord {
  gameId: string;
  blackPlayerId: string;
  whitePlayerId: string;
  boardSize: number;
  startedAt: string;
  moves: Move[];
  winner?: Color;
  scores?: { black: number; white: number };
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
  /** White may send the Black Stones they mark dead; Black sends none. */
  accept(
    gameId: string,
    moveNumber: number,
    candidates: Point[],
  ): Promise<Acceptance>;
  dispute(gameId: string, moveNumber: number): Promise<Dispute>;
  turnOnNotifications(subscription: NotificationSubscription): Promise<void>;
  turnOffNotifications(endpoint: string): Promise<void>;
  connect(gameId: string, onMove: (move: Move) => void): Promise<Connection>;
}

/**
 * A browser can leave a connection open long after the device goes offline,
 * so waiting only for it to close would hide that no Moves can arrive.
 */
function whenClosedOrOffline(socket: WebSocket): Promise<void> {
  return new Promise((resolve) => {
    const stopListening = new AbortController();
    const finish = () => {
      stopListening.abort();
      resolve();
    };
    const { signal } = stopListening;
    socket.addEventListener("close", finish, { signal });
    window.addEventListener("offline", finish, { signal });
  });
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

    accept: (gameId, moveNumber, candidates) =>
      send("POST", `/games/${gameId}/acceptances`, {
        moveNumber,
        ...(candidates.length > 0 && { candidates }),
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
      const closed = whenClosedOrOffline(socket);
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
