import { Button } from "@heroui/react";
import { useState } from "react";
import { describeProblem } from "../notifications/notification-problem.ts";
import {
  useNotifications,
  useSaveNotificationsAgain,
  useTurnOnNotifications,
} from "../notifications/use-notifications.ts";
import { useServices } from "../services/services.ts";

const DISMISSED_KEY = "notification-invitation-dismissed";

export function NotificationInvitation() {
  const { notifications } = useServices();
  const { data: areOn } = useNotifications();
  const turnOn = useTurnOnNotifications();
  const [isDismissed, setIsDismissed] = useState(
    () => localStorage.getItem(DISMISSED_KEY) !== null,
  );
  const [wasBlocked] = useState(
    () => notifications.areSupported() && notifications.areBlocked(),
  );
  useSaveNotificationsAgain(areOn === true);

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, "yes");
    setIsDismissed(true);
  }

  if (areOn !== false || isDismissed || wasBlocked) return null;
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg bg-default px-4 py-3">
      <p role="status">
        {describeProblem(turnOn) ?? "Get a notification when it's your turn."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button isDisabled={turnOn.isPending} onPress={() => turnOn.mutate()}>
          Turn on notifications
        </Button>
        <Button variant="ghost" onPress={dismiss}>
          Not now
        </Button>
      </div>
    </div>
  );
}
