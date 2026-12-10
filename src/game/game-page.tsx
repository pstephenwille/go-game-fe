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

const REFUSALS: Record<Refusal, string> = {
  "not-your-game": "You don't play in this Game.",
  "game-not-found": "There is no such Game.",
};

const PLACEMENT_PROBLEMS: Record<PlacementProblem, string> = {
  "point-occupied": "There is already a Stone on that Point.",
  "point-off-board": "That Point is not on the Board.",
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
  const isMyTurn = isBlack === isBlackNext;

  const placement = useMutation({
    mutationFn: (point: Point) =>
      gameplay.placeStone(gameId, moves.length + 1, point),
    onSuccess: (placed) => follower.add(placed),
    onError: async () => {
      setNotice(NOT_ACCEPTED);
      await follower.refresh();
    },
  });

  function choose(point: Point) {
    if (!isMyTurn || placement.isPending) return;
    const problem = engine.checkPlacement(game, point);
    setNotice(problem && PLACEMENT_PROBLEMS[problem]);
    if (!problem) placement.mutate(point);
  }

  return (
    <>
      <div>
        <p>You play {isBlack ? "Black" : "White"}.</p>
        <Message>
          {isMyTurn ? "It's your turn." : "It's your opponent's turn."}
        </Message>
      </div>
      <Board game={game} onChoose={choose} />
      {notice && <Message>{notice}</Message>}
    </>
  );
}
