import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServices } from "../services/services.ts";
import type { BrowserNotifications } from "./browser-notifications.ts";

const NOTIFICATIONS_KEY = ["notifications"];

/** Resumes them once per sign-in, however many pages ask. */
export function useResumedNotifications(
  notifications: BrowserNotifications | undefined,
) {
  return useQuery({
    queryKey: ["notifications-resumed"],
    queryFn: async () => {
      await notifications?.resumeAfterSignIn();
      return true;
    },
    enabled: notifications?.areSupported() ?? false,
    staleTime: Number.POSITIVE_INFINITY,
    retry: false,
    networkMode: "always",
  });
}

export function useNotifications() {
  const { notifications } = useServices();
  const { isPending: isResuming } = useResumedNotifications(notifications);
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: notifications.areOn,
    enabled: notifications.areSupported() && !isResuming,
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
export function useSaveNotificationsAgain(): void {
  const { notifications } = useServices();
  useQuery({
    queryKey: ["notifications-saved"],
    queryFn: async () => {
      await notifications.saveAgain();
      return true;
    },
    enabled: notifications.areSupported(),
    retry: false,
  });
}
