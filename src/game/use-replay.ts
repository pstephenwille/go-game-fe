import { useMemo, useState } from "react";
import type { GameRecord } from "../services/gameplay.ts";
import { useHeldArrowKeys } from "./use-held-arrow-keys.ts";

interface EarlierMove {
  moveNumber: number;
  moveCountAtStart: number;
}

/**
 * Follows the latest Move until the Player steps back, and then stays where
 * they are, so a new Move doesn't pull them away.
 */
export function useReplay(game: GameRecord) {
  const [earlierMove, setEarlierMove] = useState<EarlierMove>();
  const moveCount = game.moves.length;
  const moveNumber = earlierMove?.moveNumber ?? moveCount;
  const shownGame = useMemo(
    () => ({ ...game, moves: game.moves.slice(0, moveNumber) }),
    [game, moveNumber],
  );

  function show(chooseMoveNumber: (currentMoveNumber: number) => number) {
    setEarlierMove((current) => {
      const chosen = chooseMoveNumber(current?.moveNumber ?? moveCount);
      if (chosen < 1) return current;
      if (chosen >= moveCount) return undefined;
      return {
        moveNumber: chosen,
        moveCountAtStart: current?.moveCountAtStart ?? moveCount,
      };
    });
  }

  useHeldArrowKeys((step) => show((current) => current + step));

  return {
    shownGame,
    moveNumber,
    moveCount,
    isAtLatestMove: earlierMove === undefined,
    hasNewMove:
      earlierMove !== undefined && moveCount > earlierMove.moveCountAtStart,
    goTo: (chosenMoveNumber: number) => show(() => chosenMoveNumber),
  };
}

export type Replay = ReturnType<typeof useReplay>;
