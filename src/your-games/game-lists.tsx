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
import {
  type GameWithStanding,
  gameHistory,
  gamesInProgress,
} from "./game-order.ts";

const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function GameLists() {
  const { playerId, gameplay } = useServices();
  const { engine, isEngineMissing } = useEngine();
  const { data: games, isError } = useQuery({
    queryKey: ["games"],
    queryFn: () => gameplay.readGames(),
    retry: retryUnlessRefused,
  });

  if (games && engine) {
    const gamesWithStanding = games.map((played) => ({
      ...played,
      standing: readStanding(engine, played.game, playerId),
    }));
    return (
      <>
        <GameList
          heading="Games in progress"
          games={gamesInProgress(gamesWithStanding)}
          emptyMessage="You have no Games in progress."
        />
        <GameList
          heading="Game History"
          games={gameHistory(gamesWithStanding)}
          emptyMessage="None of your Games has ended yet."
        />
      </>
    );
  }
  if (isError || isEngineMissing) {
    return <Message>Your Games didn't load. Reload the page.</Message>;
  }
  return <Message>Loading…</Message>;
}

interface GameListProps {
  heading: string;
  games: GameWithStanding[];
  emptyMessage: string;
}

function GameList({ heading, games, emptyMessage }: GameListProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex w-full flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold">
        {heading}
      </h2>
      {games.length === 0 ? (
        <Message>{emptyMessage}</Message>
      ) : (
        <ul aria-labelledby={headingId} className="flex w-full flex-col gap-3">
          {games.map((played) => (
            <ListedGame key={played.game.gameId} {...played} />
          ))}
        </ul>
      )}
    </section>
  );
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
