import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId } from "react";
import { boardSizeName } from "../game/board-size-name.ts";
import { COLOR_NAMES } from "../game/color-names.ts";
import { describeGame } from "../game/describe-game.ts";
import { readStanding } from "../game/standing.ts";
import { useEngine } from "../game/use-engine.ts";
import { useOpponent } from "../game/use-opponent.ts";
import { Message } from "../message.tsx";
import { retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";
import { type GameWithStanding, inOrder } from "./game-order.ts";

const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function GameList() {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex w-full flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold">
        Games
      </h2>
      <GameListContent headingId={headingId} />
    </section>
  );
}

function GameListContent({ headingId }: { headingId: string }) {
  const { playerId, gameplay } = useServices();
  const { engine, isEngineMissing } = useEngine();
  const { data: games, isError } = useQuery({
    queryKey: ["games"],
    queryFn: () => gameplay.readGames(),
    retry: retryUnlessRefused,
  });

  if (games && engine) {
    if (games.length === 0) return <Message>You have no Games yet.</Message>;
    const gamesWithStanding = games.map((played) => ({
      ...played,
      standing: readStanding(engine, played.game, playerId),
    }));
    return (
      <ul aria-labelledby={headingId} className="flex w-full flex-col gap-3">
        {inOrder(gamesWithStanding).map((played) => (
          <ListedGame key={played.game.gameId} {...played} />
        ))}
      </ul>
    );
  }
  if (isError || isEngineMissing) {
    return <Message>Your Games didn't load. Reload the page.</Message>;
  }
  return <Message>Loading…</Message>;
}

function ListedGame({ game, lastPlayedAt, standing }: GameWithStanding) {
  const opponent = useOpponent(game);
  const { gameId } = game;
  const { myColor, isMyTurn } = standing;
  return (
    <li>
      <Link
        to="/games/$gameId"
        params={{ gameId }}
        className={`wrap-anywhere grid gap-x-6 gap-y-1 rounded-xl border bg-surface px-4 py-3 hover:bg-default sm:grid-cols-[1fr_auto] ${isMyTurn ? "border-accent" : "border-border"}`}
      >
        <span className="text-lg font-semibold">{opponent.nameAtStart}</span>
        <span className={`sm:text-right ${isMyTurn ? "font-semibold" : ""}`}>
          {describeGame(game, standing, opponent)}
        </span>
        <span className="text-muted">
          {`${boardSizeName(game.boardSize)} · You play ${COLOR_NAMES[myColor]}`}
        </span>
        <time dateTime={lastPlayedAt} className="text-muted sm:text-right">
          {`Last played ${dayFormat.format(new Date(lastPlayedAt))}`}
        </time>
      </Link>
    </li>
  );
}
