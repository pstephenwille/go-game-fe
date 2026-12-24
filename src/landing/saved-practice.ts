import type { Engine, GameRecord, Move } from "@pstephenwille/go-game-engine";

const VISITORS_KEY = "practice-board:visitor";

/** The practice Board this browser keeps for one Player, or for its visitors. */
export interface SavedPractice {
  read(engine: Engine, boardSize: number): readonly Move[];
  save(moves: readonly Move[]): void;
  clear(): void;
}

function parseMoves(
  saved: string,
  engine: Engine,
  boardSize: number,
): readonly Move[] {
  const record: GameRecord = { boardSize, moves: JSON.parse(saved) };
  engine.stonesOnBoard(record);
  return record.moves;
}

export function createSavedPractice(
  playerId: string | undefined,
): SavedPractice {
  const key = playerId ? `practice-board:${playerId}` : VISITORS_KEY;

  function takeOverFromVisitor(): void {
    const visitorsMoves = localStorage.getItem(VISITORS_KEY);
    if (visitorsMoves === null || localStorage.getItem(key) !== null) return;
    localStorage.setItem(key, visitorsMoves);
    localStorage.removeItem(VISITORS_KEY);
  }

  return {
    read(engine, boardSize) {
      if (playerId) takeOverFromVisitor();
      const saved = localStorage.getItem(key);
      if (saved === null) return [];
      try {
        return parseMoves(saved, engine, boardSize);
      } catch (error) {
        console.error("The saved practice Board can't be read", error);
        localStorage.removeItem(key);
        return [];
      }
    },

    save: (moves) => localStorage.setItem(key, JSON.stringify(moves)),

    /** Clears the visitors' too, or it would take the place of the Player's. */
    clear() {
      localStorage.removeItem(key);
      localStorage.removeItem(VISITORS_KEY);
    },
  };
}
