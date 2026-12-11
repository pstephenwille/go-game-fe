import { Switch } from "@heroui/react";
import { describeProblem } from "../alerts/alert-problem.ts";
import {
  useAlerts,
  useTurnOffAlerts,
  useTurnOnAlerts,
} from "../alerts/use-alerts.ts";
import { useServices } from "../services/services.ts";

export function AlertSwitch() {
  const { alerts } = useServices();
  const { data: areOn } = useAlerts();
  const turnOn = useTurnOnAlerts();
  const turnOff = useTurnOffAlerts();

  if (!alerts.areSupported()) return <p>This browser can't show alerts.</p>;

  const isBusy = areOn === undefined || turnOn.isPending || turnOff.isPending;
  return (
    <>
      <Switch
        size="lg"
        isSelected={areOn === true}
        isDisabled={isBusy}
        onChange={(isSelected) =>
          isSelected ? turnOn.mutate() : turnOff.mutate()
        }
      >
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Alert me in this browser
        </Switch.Content>
      </Switch>
      <p className="text-muted">
        When it's your turn, or a Game has ended, even with this site closed.
      </p>
      <p role="status">{describeProblem(turnOn)}</p>
    </>
  );
}
