import { Button } from "@heroui/react";
import { useState } from "react";
import { describeProblem } from "../alerts/alert-problem.ts";
import {
  useAlerts,
  useSaveAlertsAgain,
  useTurnOnAlerts,
} from "../alerts/use-alerts.ts";
import { useServices } from "../services/services.ts";

const DISMISSED_KEY = "alert-invitation-dismissed";

export function AlertInvitation() {
  const { alerts } = useServices();
  const { data: areOn } = useAlerts();
  const turnOn = useTurnOnAlerts();
  const [isDismissed, setIsDismissed] = useState(
    () => localStorage.getItem(DISMISSED_KEY) !== null,
  );
  const [wasBlocked] = useState(
    () => alerts.areSupported() && alerts.areBlocked(),
  );
  useSaveAlertsAgain(areOn === true);

  function dismiss() {
    localStorage.setItem(DISMISSED_KEY, "yes");
    setIsDismissed(true);
  }

  if (areOn !== false || isDismissed || wasBlocked) return null;
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg bg-default px-4 py-3">
      <p role="status">
        {describeProblem(turnOn) ?? "Get an alert when it's your turn."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button isDisabled={turnOn.isPending} onPress={() => turnOn.mutate()}>
          Turn on alerts
        </Button>
        <Button variant="ghost" onPress={dismiss}>
          Not now
        </Button>
      </div>
    </div>
  );
}
