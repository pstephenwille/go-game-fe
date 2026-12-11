import {
  type Engine,
  loadEngine,
  type PlacementProblem,
} from "@pstephenwille/go-game-engine";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Message } from "../message.tsx";
import type { GameRecord, Point } from "../services/gameplay.ts";
import { useServices } from "../services/services.ts";
import { Board } from "./board.tsx";
import type { GameFollower, Refusal } from "./game-follower.ts";
import { useGame } from "./use-game.ts";
import { useTurnTitle } from "./use-turn-title.ts";

const REFUSALS: Record<Refusal, string> = {
  "not-your-game": "You don't play in this Game.",
  "game-not-found": "There is no such Game.",
};

const PLACEMENT_PROBLEMS: Record<PlacementProblem, string> = {
  "point-occupied": "There is already a Stone on that Point.",
  "point-off-board": "That Point is not on the Board.",
  "self-capture": "That Placement would leave your Stones with no Liberties.",
  "situational-superko": "That Placement would repeat an earlier Board.",
};

const NOT_ACCEPTED = "Your Stone was not accepted.";

export function GamePage() {
  const { gameId } = useParams({ from: "/games/$gameId" });
  const { game, refusal, isReconnecting, follower } = useGame(gameId);
  const { data: engine, isError: isEngineMissing } = useQuery({
    queryKey: ["engine"],
    queryFn: loadEngine,
    staleTime: Number.POSITIVE_INFINITY,
  });

  if (refusal) return <Message>{REFUSALS[refusal]}</Message>;
  if (isEngineMissing) {
    return <Message>The Game didn't load. Reload the page.</Message>;
  }
  if (!game || !engine) return <Message>Loading…</Message>;
  return (
    <>
      <PlayGame game={game} engine={engine} follower={follower} />
      {isReconnecting && <Message>Reconnecting…</Message>}
    </>
  );
}

interface PlayGameProps {
  game: GameRecord;
  engine: Engine;
  follower: GameFollower;
}

function PlayGame({ game, engine, follower }: PlayGameProps) {
  const { playerId, gameplay } = useServices();
  const [notice, setNotice] = useState<string>();
  const { gameId, moves } = game;
  const isBlack = playerId === game.blackPlayerId;
  const isBlackNext = moves.length % 2 === 0;
  const myColor = isBlack ? "black" : "white";
  const isMyTurn = isBlack === isBlackNext;
  useTurnTitle(isMyTurn);

  const placement = useMutation({
    mutationFn: (point: Point) =>
      gameplay.placeStone(gameId, moves.length + 1, point),
    onSuccess: (placed) => follower.add(placed),
    onError: async () => {
      setNotice(NOT_ACCEPTED);
      await follower.refresh();
    },
  });

  const canPlace = isMyTurn && !placement.isPending;

  function choose(point: Point) {
    if (!canPlace) return;
    const problem = engine.checkPlacement(game, point);
    setNotice(problem && PLACEMENT_PROBLEMS[problem]);
    if (!problem) placement.mutate(point);
  }

  return (
    <div className="flex w-full flex-col gap-5 lg:flex-row-reverse lg:justify-center lg:gap-14">
      <div className="px-1 lg:w-72 lg:pt-2">
        <p className="text-muted">You play {isBlack ? "Black" : "White"}.</p>
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
          <span role="status">
            {isMyTurn ? "It's your turn." : "It's your opponent's turn."}
          </span>
        </h1>
      </div>
      <div className="flex w-full min-w-72 max-w-[min(40rem,calc(100dvh-9rem))] flex-col gap-4 self-center lg:self-start">
        <Board
          game={game}
          stones={engine.stonesOnBoard(game)}
          colorToPlace={canPlace ? myColor : undefined}
          onChoose={choose}
        />
        {notice && <Message>{notice}</Message>}
      </div>
    </div>
  );
}
