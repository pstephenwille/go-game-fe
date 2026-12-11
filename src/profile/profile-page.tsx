import { Message } from "../message.tsx";
import { useServices } from "../services/services.ts";
import { NotificationSwitch } from "./notification-switch.tsx";
import { PlayerNameForm } from "./player-name-form.tsx";
import { usePlayer } from "./use-player.ts";

export function ProfilePage() {
  const { playerId, email } = useServices();
  const { data: player, isError } = usePlayer(playerId);

  if (player) {
    return (
      <>
        <h1 className="text-3xl font-semibold tracking-tight">Your profile</h1>
        <dl className="flex max-w-full flex-col gap-1">
          <dt className="font-medium">Email</dt>
          <dd className="wrap-anywhere text-lg">{email}</dd>
          <dd className="text-muted">Only you can see this.</dd>
        </dl>
        <PlayerNameForm currentName={player.playerName ?? ""} />
        <section className="flex max-w-full flex-col gap-1">
          <h2 className="font-medium">Notifications</h2>
          <NotificationSwitch />
        </section>
      </>
    );
  }
  if (isError) {
    return <Message>Your profile didn't load. Reload the page.</Message>;
  }
  return <Message>Loading…</Message>;
}
