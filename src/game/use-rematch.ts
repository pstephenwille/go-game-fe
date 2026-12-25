import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef } from "react";
import type { LatestRematch } from "../services/rematch.ts";
import { isProblem, retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";

const REMATCH_CHECK_MILLISECONDS = 5000;
const OFFER_EXPECTED_MILLISECONDS = 5 * 60_000;
/** The Opponent acted first, and reading the latest Rematch again shows what they did. */
const OPPONENT_ACTED_FIRST = [
  "challenge-not-found",
  "challenge-already-accepted",
];

/** Someone looking through an old Game shouldn't keep sending requests. */
function isRematchExpected(
  latest: LatestRematch | undefined,
  gameEndedAt: string,
): boolean {
  const millisecondsSinceGameEnd = Date.now() - Date.parse(gameEndedAt);
  return (
    latest?.rematch?.status === "pending" ||
    millisecondsSinceGameEnd < OFFER_EXPECTED_MILLISECONDS
  );
}

export function useRematch(endedGameId: string, gameEndedAt: string) {
  const { players } = useServices();
  const queryClient = useQueryClient();
  const queryKey = ["rematch", endedGameId];
  const { data: latest } = useQuery({
    queryKey,
    queryFn: () => players.readLatestRematch(endedGameId),
    refetchInterval: ({ state }) =>
      isRematchExpected(state.data, gameEndedAt) && REMATCH_CHECK_MILLISECONDS,
    retry: retryUnlessRefused,
  });
  const openNewGame = useOpenNewGame(latest);

  const { mutate, isPending, error } = useMutation({
    mutationFn: (act: () => Promise<LatestRematch>) => act(),
    onSuccess: async (changed) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, changed);
      if (changed.rematch?.status === "accepted") {
        openNewGame(changed.rematch.gameId);
      }
    },
    onError: () => queryClient.invalidateQueries({ queryKey }),
  });

  return {
    latest,
    isSending: isPending,
    hasFailed:
      error !== null &&
      !OPPONENT_ACTED_FIRST.some((code) => isProblem(error, code)),
    offer: () =>
      mutate(async () => ({
        rematch: await players.offerRematch(endedGameId),
      })),
    accept: () =>
      mutate(async () => ({
        rematch: await players.acceptRematch(endedGameId),
      })),
    decline: () =>
      mutate(async () => ({
        rematch: await players.declineRematch(endedGameId),
      })),
    cancel: () =>
      mutate(async () => {
        await players.cancelRematch(endedGameId);
        return {};
      }),
  };
}

/**
 * Opens the new Game once a Rematch seen waiting is accepted. One that was
 * already accepted leaves the Player on the ended Game they chose to open.
 */
function useOpenNewGame(latest: LatestRematch | undefined) {
  const navigate = useNavigate();
  const wasWaiting = useRef(false);
  const rematch = latest?.rematch;

  const openNewGame = useCallback(
    (gameId: string) =>
      void navigate({ to: "/games/$gameId", params: { gameId } }),
    [navigate],
  );

  useEffect(() => {
    if (rematch?.status === "accepted" && wasWaiting.current) {
      openNewGame(rematch.gameId);
    }
    wasWaiting.current = rematch?.status === "pending";
  }, [rematch, openNewGame]);

  return openNewGame;
}
