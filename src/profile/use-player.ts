import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Player } from "../services/players.ts";
import { retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";

function playerKey(playerId: string) {
  return ["player", playerId];
}

export function usePlayer(playerId: string) {
  const { players } = useServices();
  return useQuery({
    queryKey: playerKey(playerId),
    queryFn: () => players.readPlayer(playerId),
    retry: retryUnlessRefused,
  });
}

export function useChoosePlayerName() {
  const { players } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: players.choosePlayerName,
    onSuccess: (player: Player) =>
      queryClient.setQueryData(playerKey(player.playerId), player),
  });
}
