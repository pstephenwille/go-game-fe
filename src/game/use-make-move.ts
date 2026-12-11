import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import type { Move } from "../services/gameplay.ts";
import type { GameFollower } from "./game-follower.ts";

interface AttemptedMove {
  send: () => Promise<Move>;
  onRejected: () => void;
}

/**
 * Sends one Move at a time. A ref guards it because `isPending` changes only on
 * the next render, after a fast second click.
 */
export function useMakeMove(follower: GameFollower) {
  const isSending = useRef(false);
  const { mutate, isPending } = useMutation({
    mutationFn: ({ send }: AttemptedMove) => send(),
    onSuccess: (move) => follower.add(move),
    onError: async (_error, { onRejected }) => {
      onRejected();
      await follower.refresh();
    },
    onSettled: () => {
      isSending.current = false;
    },
  });

  function makeMove(attempt: AttemptedMove): void {
    if (isSending.current) return;
    isSending.current = true;
    mutate(attempt);
  }

  return { makeMove, isSending: isPending };
}
