import type { Engine } from "@pstephenwille/go-game-engine";
import { useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Message } from "../message.tsx";
import type { GameRecord, Move, Point } from "../services/gameplay.ts";
import { useServices } from "../services/services.ts";
import { AnswerButtons, ProposalButtons } from "./agreement-buttons.tsx";
import { Board } from "./board.tsx";
import { BoardLayout } from "./board-layout.tsx";
import { CaptureCounts } from "./capture-counts.tsx";
import { COLOR_NAMES } from "./color-names.ts";
import { describeGame } from "./describe-game.ts";
import { DownloadSgfButton } from "./download-sgf-button.tsx";
import type { GameFollower, Refusal } from "./game-follower.ts";
import { MoveButtons } from "./move-buttons.tsx";
import { MOVE_PROBLEMS } from "./move-problems.ts";
import { RematchControls } from "./rematch-controls.tsx";
import { ReplayControls } from "./replay-controls.tsx";
import { ScoreTable } from "./score-table.tsx";
import { readStanding } from "./standing.ts";
import { stonesBeforeScoring } from "./stones-before-scoring.ts";
import {
  stonesAwaitingAnswer,
  useDeadStoneChoice,
} from "./use-dead-stone-choice.ts";
import { useEngine } from "./use-engine.ts";
import { useGame } from "./use-game.ts";
import { useMakeMove } from "./use-make-move.ts";
import { useOpponent } from "./use-opponent.ts";
import { useReplay } from "./use-replay.ts";
import { useTurnTitle } from "./use-turn-title.ts";

const WHITES_ANSWER =
  "You may also mark Black Stones you think are dead, and Black then answers them. If you accept without marking any, the marked Stones are removed and the Game is scored. If you dispute, the Game goes on, and once you both pass again every Stone left on the Board counts.";
const BLACKS_ANSWER =
  "If you accept, every marked Stone is removed and the Game is scored. If you dispute, none are removed and you play next, and once you both pass again every Stone left on the Board counts.";

const LATE_TO_START =
  "This Game is taking longer than usual to start. It will open here when it's ready, or you can come back later.";

const REFUSALS: Record<Refusal, string> = {
  "not-your-game": "You don't play in this Game.",
  "game-not-found": "There is no such Game.",
  "failed-start":
    "This Game couldn't be started, so it was called off. Please create a new Challenge.",
};

export function GamePage() {
  const { gameId } = useParams({ from: "/players-only/games/$gameId" });
  const { game, refusal, isReconnecting, isLateToStart, follower } =
    useGame(gameId);
  const { engine, isEngineMissing } = useEngine();

  if (refusal) return <Message>{REFUSALS[refusal]}</Message>;
  if (isEngineMissing) {
    return <Message>The Game didn't load. Reload the page.</Message>;
  }
  if (!game && isLateToStart) return <Message>{LATE_TO_START}</Message>;
  if (!game || !engine) return <Message>Loading…</Message>;
  return (
    <PlayGame
      game={game}
      engine={engine}
      follower={follower}
      isReconnecting={isReconnecting}
    />
  );
}

interface PlayGameProps {
  game: GameRecord;
  engine: Engine;
  follower: GameFollower;
  isReconnecting: boolean;
}

function PlayGame({ game, engine, follower, isReconnecting }: PlayGameProps) {
  const { playerId, gameplay } = useServices();
  const opponent = useOpponent(game);
  const [notice, setNotice] = useState<string>();
  const { gameId, moves } = game;
  const standing = useMemo(
    () => readStanding(engine, game, playerId),
    [engine, game, playerId],
  );
  const { myColor, gameEnd, dueMove, score, isMyTurn } = standing;
  useTurnTitle(isMyTurn);
  const replay = useReplay(game);
  const { shownGame, isAtLatestMove } = replay;

  const { makeMove, isSending } = useMakeMove(follower);
  const isAnsweringProposal = moves.at(-1)?.type === "dead-stone-proposal";
  const deadStoneChoice = useDeadStoneChoice(
    engine,
    game,
    isAnsweringProposal ? "acceptance" : "dead-stone-proposal",
  );
  const canMove = isMyTurn && !isSending && isAtLatestMove;
  const isChoosingDeadStones =
    canMove && (dueMove === "dead-stone-proposal" || isAnsweringProposal);
  const moveNumber = moves.length + 1;
  const hasDispute = moves.some((move) => move.type === "dispute");

  function send(attempt: () => Promise<Move>, rejection: string) {
    setNotice(undefined);
    makeMove({ send: attempt, onRejected: () => setNotice(rejection) });
  }

  function choose(point: Point) {
    if (isChoosingDeadStones) {
      const problem = deadStoneChoice.toggle(point);
      setNotice(problem && MOVE_PROBLEMS[problem]);
      return;
    }
    if (!canMove || dueMove) return;
    const problem = engine.checkMove(game, { type: "placement", point });
    setNotice(problem && MOVE_PROBLEMS[problem]);
    if (problem) return;
    send(
      () => gameplay.placeStone(gameId, moveNumber, point),
      "Your Stone was not accepted.",
    );
  }

  const resign = () =>
    send(
      () => gameplay.resign(gameId, moveNumber),
      "Your Resignation was not accepted.",
    );

  const chosenDead = isChoosingDeadStones ? deadStoneChoice.chosen : [];
  const markedDead = [
    ...stonesAwaitingAnswer(engine, shownGame),
    ...chosenDead,
  ];
  const shownScore = isAtLatestMove ? score : undefined;

  function controls() {
    const lastMove = moves.at(-1);
    if (gameEnd && lastMove) {
      return (
        <RematchControls
          key={gameId}
          endedGameId={gameId}
          gameEndedAt={lastMove.madeAt}
          opponent={opponent}
        />
      );
    }
    if (!isAtLatestMove) {
      return isMyTurn ? (
        <p className="text-muted">Go to the latest Move to make yours.</p>
      ) : undefined;
    }
    if (dueMove === "dead-stone-proposal") {
      return isMyTurn ? (
        <ProposalButtons
          isDisabled={!canMove}
          opponentName={opponent.name}
          onPropose={() =>
            send(
              () =>
                gameplay.proposeDeadStones(
                  gameId,
                  moveNumber,
                  deadStoneChoice.chosen,
                ),
              "Your Dead Stone Proposal was not accepted.",
            )
          }
          onResign={resign}
        />
      ) : undefined;
    }
    if (dueMove === "answer") {
      return isMyTurn ? (
        <AnswerButtons
          isDisabled={!canMove}
          opponentName={opponent.name}
          explanation={isAnsweringProposal ? WHITES_ANSWER : BLACKS_ANSWER}
          onAccept={() =>
            send(
              () => gameplay.accept(gameId, moveNumber, chosenDead),
              "Your Acceptance was not accepted.",
            )
          }
          onDispute={() =>
            send(
              () => gameplay.dispute(gameId, moveNumber),
              "Your Dispute was not accepted.",
            )
          }
          onResign={resign}
        />
      ) : undefined;
    }
    return (
      <MoveButtons
        isDisabled={!canMove}
        opponentName={opponent.name}
        hasDispute={hasDispute}
        onPass={() =>
          send(
            () => gameplay.pass(gameId, moveNumber),
            "Your Pass was not accepted.",
          )
        }
        onResign={resign}
      />
    );
  }

  return (
    <BoardLayout
      heading={
        <>
          <p className="text-muted">{`You play ${COLOR_NAMES[myColor]} against ${opponent.name}.`}</p>
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
            <span role="status">{describeGame(game, standing, opponent)}</span>
          </h1>
          {isReconnecting && <Message>Reconnecting…</Message>}
        </>
      }
      board={
        <>
          <Board
            game={shownGame}
            stones={engine.stonesOnBoard(shownGame)}
            score={shownScore}
            colorToPlace={canMove && !dueMove ? myColor : undefined}
            markedDead={markedDead}
            stonesBeforeScoring={stonesBeforeScoring(
              engine,
              shownGame,
              shownScore,
            )}
            onChoose={choose}
          />
          {notice && <Message>{notice}</Message>}
        </>
      }
      controls={
        <div className="flex flex-col gap-5">
          <ReplayControls replay={replay} />
          {score && <ScoreTable score={score} />}
          {controls()}
          {gameEnd && <DownloadSgfButton engine={engine} endedGame={game} />}
          <CaptureCounts
            captures={engine.captures(shownGame)}
            myColor={myColor}
            opponent={opponent}
          />
        </div>
      }
    />
  );
}
