import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServices } from "../services/services.ts";

const NOTIFICATIONS_KEY = ["notifications"];

export function useNotifications() {
  const { notifications } = useServices();
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: notifications.areOn,
    enabled: notifications.areSupported(),
    networkMode: "always",
  });
}

export function useTurnOnNotifications() {
  const { notifications } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notifications.turnOn,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

export function useTurnOffNotifications() {
  const { notifications } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notifications.turnOff,
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

/** Repairs an address that Gameplay lost, or that another Player last used. */
export function useSaveNotificationsAgain(areOn: boolean): void {
  const { notifications } = useServices();
  useQuery({
    queryKey: ["notifications-saved"],
    queryFn: async () => {
      await notifications.saveAgain();
      return true;
    },
    enabled: areOn,
    retry: false,
  });
}
