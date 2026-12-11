import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServices } from "../services/services.ts";

const ALERTS_KEY = ["alerts"];

export function useAlerts() {
  const { alerts } = useServices();
  return useQuery({
    queryKey: ALERTS_KEY,
    queryFn: alerts.areOn,
    enabled: alerts.areSupported(),
    networkMode: "always",
  });
}

export function useTurnOnAlerts() {
  const { alerts } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: alerts.turnOn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ALERTS_KEY }),
  });
}

export function useTurnOffAlerts() {
  const { alerts } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: alerts.turnOff,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ALERTS_KEY }),
  });
}

/** Repairs an address that Gameplay lost, or that another Player last used. */
export function useSaveAlertsAgain(areOn: boolean): void {
  const { alerts } = useServices();
  useQuery({
    queryKey: ["alerts-saved"],
    queryFn: async () => {
      await alerts.saveAgain();
      return true;
    },
    enabled: areOn,
    retry: false,
  });
}
