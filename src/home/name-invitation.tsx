import { Link } from "@tanstack/react-router";
import { usePlayer } from "../profile/use-player.ts";
import { useServices } from "../services/services.ts";

export function NameInvitation() {
  const { playerId } = useServices();
  const { data: player } = usePlayer(playerId);
  if (!player || player.playerName) return null;
  return (
    <p className="w-full rounded-lg bg-default px-4 py-3">
      Your friends see you as "Your friend".{" "}
      <Link to="/profile" className="font-medium underline">
        Choose a name
      </Link>
    </p>
  );
}
