import { useCallback, useEffect, useState } from "react";
import type { GameRecord } from "../services/gameplay.ts";

interface EarlierMove {
  moveNumber: number;
  moveCountAtStart: number;
}

const TAKES_ARROW_KEYS =
  "input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog]";

function isTakenElsewhere(event: KeyboardEvent): boolean {
  const hasModifier =
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  return (
    hasModifier ||
    (event.target instanceof Element &&
      event.target.closest(TAKES_ARROW_KEYS) !== null)
  );
}

/**
 * Follows the latest Move until the Player steps back, and then stays where
 * they are, so a new Move doesn't pull them away.
 */
export function useReplay(game: GameRecord) {
  const [earlierMove, setEarlierMove] = useState<EarlierMove>();
  const moveCount = game.moves.length;
  const moveNumber = earlierMove?.moveNumber ?? moveCount;

  const goTo = useCallback(
    (chosenMoveNumber: number) => {
      if (chosenMoveNumber < 1) return;
      setEarlierMove((current) =>
        chosenMoveNumber >= moveCount
          ? undefined
          : {
              moveNumber: chosenMoveNumber,
              moveCountAtStart: current?.moveCountAtStart ?? moveCount,
            },
      );
    },
    [moveCount],
  );

  useEffect(() => {
    function stepWithArrowKeys(event: KeyboardEvent) {
      if (isTakenElsewhere(event)) return;
      if (event.key === "ArrowLeft") goTo(moveNumber - 1);
      if (event.key === "ArrowRight") goTo(moveNumber + 1);
    }
    window.addEventListener("keydown", stepWithArrowKeys);
    return () => window.removeEventListener("keydown", stepWithArrowKeys);
  }, [goTo, moveNumber]);

  return {
    shownGame: { ...game, moves: game.moves.slice(0, moveNumber) },
    moveNumber,
    moveCount,
    isAtLatestMove: earlierMove === undefined,
    hasNewMove:
      earlierMove !== undefined && moveCount > earlierMove.moveCountAtStart,
    goTo,
  };
}

export type Replay = ReturnType<typeof useReplay>;
