import type { AlertPermission } from "./browser-alerts.ts";

interface AttemptToTurnOn {
  data: AlertPermission | undefined;
  isError: boolean;
}

export function describeProblem({
  data,
  isError,
}: AttemptToTurnOn): string | undefined {
  if (data === "denied") {
    return "Your browser is blocking alerts. Allow them for this site in its settings.";
  }
  if (isError) return "That didn't work. Try again.";
  return undefined;
}
