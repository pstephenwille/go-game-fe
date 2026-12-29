import type {
  Connection,
  Gameplay,
  GameRecord,
  Move,
} from "../services/gameplay.ts";
import type { Players } from "../services/players.ts";
import { isProblem } from "../services/request.ts";

const NEW_GAME_PATIENCE_MILLISECONDS = 30_000;
const FIRST_RETRY_MILLISECONDS = 500;
const LONGEST_RETRY_MILLISECONDS = 10_000;

export type Refusal = "not-your-game" | "game-not-found" | "failed-start";

export interface GameView {
  game?: GameRecord;
  refusal?: Refusal;
  isReconnecting: boolean;
  isLateToStart: boolean;
}

function retryDelay(failureCount: number): number {
  return Math.min(
    FIRST_RETRY_MILLISECONDS * 2 ** failureCount,
    LONGEST_RETRY_MILLISECONDS,
  );
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** Keeps one Game up to date until it is stopped. */
export class GameFollower {
  private readonly gameplay: Gameplay;
  private readonly players: Players;
  private readonly gameId: string;
  private readonly onChange: (view: GameView) => void;
  private readonly startedAt = Date.now();
  private readonly latestMoves = new Map<number, Move>();
  private view: GameView = { isReconnecting: false, isLateToStart: false };
  private connection?: Connection;
  private isStopped = false;

  constructor(
    gameplay: Gameplay,
    players: Players,
    gameId: string,
    onChange: (view: GameView) => void,
  ) {
    this.gameplay = gameplay;
    this.players = players;
    this.gameId = gameId;
    this.onChange = onChange;
  }

  /**
   * Connects before reading, so that no Move falls between the two. Reads even
   * when the connection is refused, because only the reply says why.
   */
  async follow(): Promise<void> {
    let failureCount = 0;
    while (!this.isStopped && !this.view.refusal) {
      this.connection = await this.connect();
      const isUpToDate = await this.refresh();
      if (this.isStopped) break;
      if (this.connection && isUpToDate) {
        failureCount = 0;
        this.show({ isReconnecting: false });
        await this.connection.closed;
      }
      this.connection?.close();
      if (this.isStopped || this.view.refusal) return;
      this.show({ isReconnecting: this.view.game !== undefined });
      await wait(retryDelay(failureCount));
      failureCount += 1;
    }
    this.connection?.close();
  }

  stop(): void {
    this.isStopped = true;
    this.connection?.close();
  }

  async refresh(): Promise<boolean> {
    try {
      this.showLongest(await this.gameplay.readGame(this.gameId));
      return true;
    } catch (error) {
      await this.explain(error);
      return false;
    }
  }

  async add(move: Move): Promise<void> {
    this.latestMoves.set(move.moveNumber, move);
    const { game } = this.view;
    if (!game) return;
    this.showLongest(game);
    const isMissingMoves =
      move.moveNumber > (this.view.game?.moves.length ?? 0);
    if (isMissingMoves) await this.refresh();
  }

  private async connect(): Promise<Connection | undefined> {
    try {
      return await this.gameplay.connect(this.gameId, (move) => this.add(move));
    } catch (error) {
      console.warn(error);
      return undefined;
    }
  }

  private showLongest(candidate: GameRecord): void {
    const current = this.view.game;
    const isBehind =
      current !== undefined && candidate.moves.length < current.moves.length;
    const moves = [...(isBehind ? current : candidate).moves];
    let next = this.latestMoves.get(moves.length + 1);
    while (next) {
      moves.push(next);
      next = this.latestMoves.get(moves.length + 1);
    }
    this.show({ game: { ...candidate, moves } });
  }

  private async explain(error: unknown): Promise<void> {
    if (isProblem(error, "not-your-game")) {
      this.show({ refusal: "not-your-game" });
    } else if (isProblem(error, "game-not-found")) {
      const isLate =
        Date.now() - this.startedAt > NEW_GAME_PATIENCE_MILLISECONDS;
      if (isLate) await this.explainLateGame();
    } else {
      console.warn(error);
    }
  }

  /** Gameplay can't tell a Game it hasn't created yet from one that never was, but Players knows which were started. */
  private async explainLateGame(): Promise<void> {
    try {
      const { canStillStart } = await this.players.readGameStart(this.gameId);
      if (canStillStart) this.show({ isLateToStart: true });
      else await this.callOffUnlessCreated();
    } catch (error) {
      if (isProblem(error, "game-not-found")) {
        this.show({ refusal: "game-not-found" });
      } else if (isProblem(error, "not-your-game")) {
        this.show({ refusal: "not-your-game" });
      } else {
        console.warn(error);
      }
    }
  }

  /** Gameplay creates no Game once Players says it can't start, so only an answer after that is final. */
  private async callOffUnlessCreated(): Promise<void> {
    try {
      this.showLongest(await this.gameplay.readGame(this.gameId));
    } catch (error) {
      if (!isProblem(error, "game-not-found")) throw error;
      this.show({ refusal: "failed-start" });
    }
  }

  private show(change: Partial<GameView>): void {
    if (this.isStopped) return;
    this.view = { ...this.view, ...change };
    this.onChange(this.view);
  }
}
