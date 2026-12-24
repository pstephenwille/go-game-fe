import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { boardSizeName } from "../game/board-size-name.ts";
import { useOpponentWithId } from "../game/use-opponent.ts";
import { Message } from "../message.tsx";
import type { PendingRematch } from "../services/rematch.ts";
import { retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";

const offeredFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function WaitingRematchList() {
  const headingId = useId();
  const { players } = useServices();
  const { data: rematches, isError } = useQuery({
    queryKey: ["waiting-rematches"],
    queryFn: () => players.listPendingRematches(),
    retry: retryUnlessRefused,
  });

  if (isError) {
    return <Message>Your Rematches didn't load. Reload the page.</Message>;
  }
  if (!rematches?.length) return undefined;
  return (
    <section aria-labelledby={headingId} className="flex w-full flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold">
        Rematches
      </h2>
      <ul aria-labelledby={headingId} className="flex w-full flex-col gap-3">
        {rematches.map((rematch) => (
          <WaitingRematch key={rematch.endedGameId} {...rematch} />
        ))}
      </ul>
    </section>
  );
}

function WaitingRematch({
  endedGameId,
  boardSize,
  creatorPlayerId,
  opponentPlayerId,
  createdAt,
}: PendingRematch) {
  const { playerId } = useServices();
  const isMyOffer = creatorPlayerId === playerId;
  const otherPlayer = useOpponentWithId(
    isMyOffer ? opponentPlayerId : creatorPlayerId,
  );
  return (
    <li>
      <Link
        to="/games/$gameId"
        params={{ gameId: endedGameId }}
        className={`wrap-anywhere flex flex-col gap-1 rounded-xl border bg-surface px-4 py-3 hover:bg-default ${isMyOffer ? "border-border" : "border-accent"}`}
      >
        <span className="text-lg font-semibold">
          {isMyOffer
            ? `Waiting for ${otherPlayer.name} to answer your Rematch.`
            : `${otherPlayer.nameAtStart} offers you a Rematch.`}
        </span>
        <span className="flex flex-wrap justify-between gap-x-6 gap-y-1 text-muted">
          <span>{boardSizeName(boardSize)}</span>
          <time dateTime={createdAt}>
            {`Offered ${offeredFormat.format(new Date(createdAt))}`}
          </time>
        </span>
      </Link>
    </li>
  );
}
