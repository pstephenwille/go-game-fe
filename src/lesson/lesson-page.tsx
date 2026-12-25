import { Button } from "@heroui/react";
import type { Engine, GameRecord, Point } from "@pstephenwille/go-game-engine";
import { useState } from "react";
import { ChallengeButton } from "../challenges/challenge-button.tsx";
import { Board } from "../game/board.tsx";
import { BoardLayout } from "../game/board-layout.tsx";
import { MOVE_PROBLEMS } from "../game/move-problems.ts";
import { useEngine } from "../game/use-engine.ts";
import { Message } from "../message.tsx";
import { LESSON_STEPS, type LessonStep } from "./lesson-steps.ts";

const LESSON_BOARD_SIZE = 9;

export function LessonPage() {
  const { engine, isEngineMissing } = useEngine();
  const [stepIndex, setStepIndex] = useState(0);
  const step = LESSON_STEPS[stepIndex];
  if (isEngineMissing) {
    return <Message>The lesson didn't load. Reload the page.</Message>;
  }
  if (!engine || !step) return <Message>Loading…</Message>;
  const isLastStep = stepIndex === LESSON_STEPS.length - 1;
  return (
    <Step
      key={stepIndex}
      engine={engine}
      step={step}
      stepNumber={stepIndex + 1}
      onNext={isLastStep ? undefined : () => setStepIndex(stepIndex + 1)}
    />
  );
}

interface StepProps {
  engine: Engine;
  step: LessonStep;
  stepNumber: number;
  /** Absent on the last step. */
  onNext?: () => void;
}

function Step({ engine, step, stepNumber, onNext }: StepProps) {
  const [placedPoint, setPlacedPoint] = useState<Point>();
  const [notice, setNotice] = useState<string>();
  const record: GameRecord = {
    boardSize: LESSON_BOARD_SIZE,
    moves: placedPoint
      ? [...step.setup, { type: "placement", point: placedPoint }]
      : step.setup,
  };

  function choose(point: Point) {
    if (placedPoint) return;
    const problem = engine.checkMove(record, { type: "placement", point });
    if (problem) {
      setNotice(MOVE_PROBLEMS[problem]);
      return;
    }
    const isRight = step.rightPoints.some(
      ({ column, row }) => column === point.column && row === point.row,
    );
    setNotice(isRight ? step.success : step.hint);
    if (isRight) setPlacedPoint(point);
  }

  return (
    <BoardLayout
      heading={
        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">
            Learn to capture Stones
          </h1>
          <p className="text-muted">{`Step ${stepNumber} of ${LESSON_STEPS.length}`}</p>
          <Message>{step.instruction}</Message>
        </div>
      }
      board={
        <Board
          game={record}
          stones={engine.stonesOnBoard(record)}
          colorToPlace={placedPoint ? undefined : "black"}
          onChoose={choose}
        />
      }
      controls={
        <div className="flex flex-col items-start gap-4">
          {notice && <Message>{notice}</Message>}
          {placedPoint && onNext && (
            <Button size="lg" onPress={onNext}>
              Next
            </Button>
          )}
          {placedPoint && !onNext && <ChallengeButton />}
        </div>
      }
    />
  );
}
