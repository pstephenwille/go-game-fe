import { Button } from "@heroui/react";
import type { Engine } from "@pstephenwille/go-game-engine";
import { Link } from "@tanstack/react-router";
import { useAccount } from "../accounts/account.ts";
import { ChallengeButton } from "../challenges/challenge-button.tsx";
import { Board } from "../game/board.tsx";
import { BoardLayout } from "../game/board-layout.tsx";
import { ScoreTable } from "../game/score-table.tsx";
import { stonesBeforeScoring } from "../game/stones-before-scoring.ts";
import { useEngine } from "../game/use-engine.ts";
import { Message } from "../message.tsx";
import { describePractice } from "./describe-practice.ts";
import { createSavedPractice } from "./saved-practice.ts";
import { usePracticeBoard } from "./use-practice-board.ts";

export function LandingPage() {
  const { engine, isEngineMissing } = useEngine();
  if (isEngineMissing) {
    return <Message>The Board didn't load. Reload the page.</Message>;
  }
  if (!engine) return <Message>Loading…</Message>;
  return <Welcome engine={engine} />;
}

function Welcome({ engine }: { engine: Engine }) {
  const account = useAccount();
  const playerId =
    account.status === "player" ? account.services.playerId : undefined;
  const {
    record,
    notice,
    score,
    isChoosingDeadStones,
    markedDead,
    choose,
    pass,
    scoreGame,
    startOver,
  } = usePracticeBoard(engine, createSavedPractice(playerId));
  const isPlaying = !score && !isChoosingDeadStones;
  return (
    <BoardLayout
      heading={
        <div className="flex flex-col items-start gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">
            Play Go with a friend
          </h1>
          <p className="text-muted">
            Send a friend a link, then play together in your browsers.
          </p>
          <ChallengeButton />
          <p>
            New to Go?{" "}
            <Link to="/learn" className="font-medium underline">
              Learn to capture Stones
            </Link>
          </p>
          <p className="lg:pt-6">
            Try it now. You place the Stones for both sides.
          </p>
          <p role="status" className="text-xl font-semibold tracking-tight">
            {describePractice(engine, record, score, isChoosingDeadStones)}
          </p>
        </div>
      }
      board={
        <>
          <Board
            game={record}
            stones={engine.stonesOnBoard(record)}
            score={score}
            colorToPlace={isPlaying ? engine.colorToMove(record) : undefined}
            markedDead={markedDead}
            stonesBeforeScoring={stonesBeforeScoring(engine, record, score)}
            onChoose={choose}
          />
          {notice && <Message>{notice}</Message>}
        </>
      }
      controls={
        <div className="flex flex-col gap-5">
          {score && <ScoreTable score={score} />}
          <div className="flex gap-3">
            {isPlaying && (
              <Button size="lg" variant="secondary" onPress={pass}>
                Pass
              </Button>
            )}
            {isChoosingDeadStones && (
              <Button size="lg" onPress={scoreGame}>
                Score
              </Button>
            )}
            <Button
              size="lg"
              variant="secondary"
              isDisabled={record.moves.length === 0}
              onPress={startOver}
            >
              Start over
            </Button>
          </div>
        </div>
      }
    />
  );
}
