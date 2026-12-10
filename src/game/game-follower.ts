import type {
  Connection,
  Gameplay,
  GameRecord,
  Placement,
} from "../services/gameplay.ts";
import { isProblem } from "../services/request.ts";

const NEW_GAME_PATIENCE_MILLISECONDS = 30_000;
const FIRST_RETRY_MILLISECONDS = 500;
const LONGEST_RETRY_MILLISECONDS = 10_000;

export type Refusal = "not-your-game" | "game-not-found";

export interface GameView {
  game?: GameRecord;
  refusal?: Refusal;
  isReconnecting: boolean;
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
  private readonly gameId: string;
  private readonly onChange: (view: GameView) => void;
  private readonly startedAt = Date.now();
  private readonly placements = new Map<number, Placement>();
  private view: GameView = { isReconnecting: false };
  private connection?: Connection;
  private isStopped = false;

  constructor(
    gameplay: Gameplay,
    gameId: string,
    onChange: (view: GameView) => void,
  ) {
    this.gameplay = gameplay;
    this.gameId = gameId;
    this.onChange = onChange;
  }

  /**
   * Connects before reading, so that no Stone falls between the two. Reads even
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
      this.explain(error);
      return false;
    }
  }

  async add(placement: Placement): Promise<void> {
    this.placements.set(placement.moveNumber, placement);
    const { game } = this.view;
    if (!game) return;
    this.showLongest(game);
    const isMissingStones =
      placement.moveNumber > (this.view.game?.moves.length ?? 0);
    if (isMissingStones) await this.refresh();
  }

  private async connect(): Promise<Connection | undefined> {
    try {
      return await this.gameplay.connect(this.gameId, (placement) =>
        this.add(placement),
      );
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
    let next = this.placements.get(moves.length + 1);
    while (next) {
      moves.push(next);
      next = this.placements.get(moves.length + 1);
    }
    this.show({ game: { ...candidate, moves } });
  }

  private explain(error: unknown): void {
    if (isProblem(error, "not-your-game")) {
      this.show({ refusal: "not-your-game" });
    } else if (isProblem(error, "game-not-found")) {
      const isTooLate =
        Date.now() - this.startedAt > NEW_GAME_PATIENCE_MILLISECONDS;
      if (isTooLate) this.show({ refusal: "game-not-found" });
    } else {
      console.warn(error);
    }
  }

  private show(change: Partial<GameView>): void {
    if (this.isStopped) return;
    this.view = { ...this.view, ...change };
    this.onChange(this.view);
  }
}
