import {
  type Engine,
  loadEngine,
  type PlacementProblem,
} from "@pstephenwille/go-game-engine";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Message } from "../message.tsx";
import type { GameRecord, Point } from "../services/gameplay.ts";
import { useServices } from "../services/services.ts";
import { Board } from "./board.tsx";
import { colorToMove, describeGame } from "./describe-game.ts";
import type { GameFollower, Refusal } from "./game-follower.ts";
import { MoveButtons } from "./move-buttons.tsx";
import { ScoreTable } from "./score-table.tsx";
import { useGame } from "./use-game.ts";
import { useMakeMove } from "./use-make-move.ts";
import { useTurnTitle } from "./use-turn-title.ts";

const REFUSALS: Record<Refusal, string> = {
  "not-your-game": "You don't play in this Game.",
  "game-not-found": "There is no such Game.",
};

const PLACEMENT_PROBLEMS: Record<PlacementProblem, string> = {
  "point-occupied": "There is already a Stone on that Point.",
  "point-off-board": "That Point is not on the Board.",
  "self-capture": "That Placement would leave your Stones with no Liberties.",
  "game-ended": "The Game has ended.",
  "situational-superko": "That Placement would repeat an earlier Board.",
};

export function GamePage() {
  const { gameId } = useParams({ from: "/players-only/games/$gameId" });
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
  const myColor = isBlack ? "black" : "white";
  const gameEnd = engine.gameEnd(game);
  const score = gameEnd?.reason === "passes" ? engine.score(game) : undefined;
  const isMyTurn = !gameEnd && myColor === colorToMove(game);
  useTurnTitle(isMyTurn);

  const { makeMove, isSending } = useMakeMove(follower);
  const canMove = isMyTurn && !isSending;
  const moveNumber = moves.length + 1;

  function choose(point: Point) {
    if (!canMove) return;
    const problem = engine.checkPlacement(game, point);
    setNotice(problem && PLACEMENT_PROBLEMS[problem]);
    if (problem) return;
    makeMove({
      send: () => gameplay.placeStone(gameId, moveNumber, point),
      onRejected: () => setNotice("Your Stone was not accepted."),
    });
  }

  function pass() {
    setNotice(undefined);
    makeMove({
      send: () => gameplay.pass(gameId, moveNumber),
      onRejected: () => setNotice("Your Pass was not accepted."),
    });
  }

  function resign() {
    setNotice(undefined);
    makeMove({
      send: () => gameplay.resign(gameId, moveNumber),
      onRejected: () => setNotice("Your Resignation was not accepted."),
    });
  }

  return (
    <div className="grid w-full gap-5 lg:grid-cols-[min(40rem,calc(100dvh-9rem))_minmax(0,18rem)] lg:grid-rows-[auto_1fr] lg:justify-center lg:gap-x-14">
      <div className="px-1 lg:col-start-2 lg:pt-2">
        <p className="text-muted">You play {isBlack ? "Black" : "White"}.</p>
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
          <span role="status">
            {describeGame(game, gameEnd, score, myColor)}
          </span>
        </h1>
      </div>
      <div className="flex w-full min-w-72 max-w-[min(40rem,calc(100dvh-9rem))] flex-col gap-4 justify-self-center lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <Board
          game={game}
          stones={engine.stonesOnBoard(game)}
          score={score}
          colorToPlace={canMove ? myColor : undefined}
          onChoose={choose}
        />
        {notice && <Message>{notice}</Message>}
      </div>
      {score && (
        <div className="px-1 lg:col-start-2">
          <ScoreTable score={score} />
        </div>
      )}
      {!gameEnd && (
        <div className="px-1 lg:col-start-2">
          <MoveButtons isDisabled={!canMove} onPass={pass} onResign={resign} />
        </div>
      )}
    </div>
  );
}
