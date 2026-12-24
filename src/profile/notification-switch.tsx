import { Switch } from "@heroui/react";
import { describeProblem } from "../notifications/notification-problem.ts";
import {
  useNotifications,
  useTurnOffNotifications,
  useTurnOnNotifications,
} from "../notifications/use-notifications.ts";
import { useServices } from "../services/services.ts";

export function NotificationSwitch() {
  const { notifications } = useServices();
  const { data: areOn } = useNotifications();
  const turnOn = useTurnOnNotifications();
  const turnOff = useTurnOffNotifications();

  if (!notifications.areSupported())
    return <p>This browser can't show notifications.</p>;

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
          Notify me in this browser
        </Switch.Content>
      </Switch>
      <p className="text-muted">
        When it's your turn, a Game has ended, or your Opponent offers or
        answers a Rematch, even with this site closed.
      </p>
      <p role="status">{describeProblem(turnOn)}</p>
    </>
  );
}
