import type { Engine } from "@pstephenwille/go-game-engine";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { Message } from "../message.tsx";
import type { GameRecord, Point } from "../services/gameplay.ts";
import { useServices } from "../services/services.ts";
import { Board } from "./board.tsx";
import { BoardLayout } from "./board-layout.tsx";
import { colorToMove, describeGame } from "./describe-game.ts";
import type { GameFollower, Refusal } from "./game-follower.ts";
import { MoveButtons } from "./move-buttons.tsx";
import { PLACEMENT_PROBLEMS } from "./placement-problems.ts";
import { ScoreTable } from "./score-table.tsx";
import { useEngine } from "./use-engine.ts";
import { useGame } from "./use-game.ts";
import { useMakeMove } from "./use-make-move.ts";
import { useOpponent } from "./use-opponent.ts";
import { useTurnTitle } from "./use-turn-title.ts";

const REFUSALS: Record<Refusal, string> = {
  "not-your-game": "You don't play in this Game.",
  "game-not-found": "There is no such Game.",
};

export function GamePage() {
  const { gameId } = useParams({ from: "/players-only/games/$gameId" });
  const { game, refusal, isReconnecting, follower } = useGame(gameId);
  const { engine, isEngineMissing } = useEngine();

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
  const opponent = useOpponent(game);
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
    <BoardLayout
      heading={
        <>
          <p className="text-muted">{`You play ${isBlack ? "Black" : "White"} against ${opponent.name}.`}</p>
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
            <span role="status">
              {describeGame(game, gameEnd, score, myColor, opponent)}
            </span>
          </h1>
        </>
      }
      board={
        <>
          <Board
            game={game}
            stones={engine.stonesOnBoard(game)}
            score={score}
            colorToPlace={canMove ? myColor : undefined}
            onChoose={choose}
          />
          {notice && <Message>{notice}</Message>}
        </>
      }
      controls={
        <>
          {score && <ScoreTable score={score} />}
          {!gameEnd && (
            <MoveButtons
              isDisabled={!canMove}
              opponentName={opponent.name}
              onPass={pass}
              onResign={resign}
            />
          )}
        </>
      }
    />
  );
}
