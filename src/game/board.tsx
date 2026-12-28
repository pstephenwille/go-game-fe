import type { GameRecord, Score, Stone } from "@pstephenwille/go-game-engine";
import { useRef, useState } from "react";
import { Message } from "../message.tsx";
import type { Point } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";
import { COLOR_NAMES } from "./color-names.ts";

const STAR_POINTS_BY_BOARD_SIZE: Record<number, Point[]> = {
  9: [
    { column: 3, row: 3 },
    { column: 7, row: 3 },
    { column: 5, row: 5 },
    { column: 3, row: 7 },
    { column: 7, row: 7 },
  ],
  13: [
    { column: 4, row: 4 },
    { column: 10, row: 4 },
    { column: 7, row: 7 },
    { column: 4, row: 10 },
    { column: 10, row: 10 },
  ],
  19: [
    { column: 4, row: 4 },
    { column: 10, row: 4 },
    { column: 16, row: 4 },
    { column: 4, row: 10 },
    { column: 10, row: 10 },
    { column: 16, row: 10 },
    { column: 4, row: 16 },
    { column: 10, row: 16 },
    { column: 16, row: 16 },
  ],
};

const STONE_FILLS: Record<Color, string> = {
  black: "url(#black-stone)",
  white: "url(#white-stone)",
};

const MARK_COLORS: Record<Color, string> = {
  black: "#f4f2ed",
  white: "#2b2826",
};

const SURROUNDED_MARK_FILLS: Record<Color, string> = {
  black: "#2b2826",
  white: "#f4f2ed",
};

function isSamePoint(left: Point, right: Point): boolean {
  return left.column === right.column && left.row === right.row;
}

function allPoints(boardSize: number): Point[] {
  return Array.from({ length: boardSize ** 2 }, (_, index) => ({
    column: (index % boardSize) + 1,
    row: Math.floor(index / boardSize) + 1,
  }));
}

/** Reaches just past the Point's edge, to hide gaps between neighbors' lines. */
const LINE_START = -0.05;
const LINE_END = 2.05;

interface Preview {
  point: Point;
  moveCount: number;
}

interface BoardProps {
  game: GameRecord;
  stones: Stone[];
  /** Marks the Points that count. None unless the Game is scored. */
  score?: Score;
  /** The Color the Player may place now. None while they have to wait. */
  colorToPlace?: Color;
  /** Stones still on the Board that are chosen or proposed as dead. */
  markedDead?: Point[];
  /** Those no longer on the Board were removed as dead, and are shown faded in their Colors. */
  stonesBeforeScoring?: Stone[];
  onChoose: (point: Point) => void;
}

export function Board({
  game,
  stones,
  score,
  colorToPlace,
  markedDead = [],
  stonesBeforeScoring = [],
  onChoose,
}: BoardProps) {
  const { boardSize, moves } = game;
  const [preview, setPreview] = useState<Preview>();
  const pressedWith = useRef<string>(undefined);
  const lastPoint = moves.findLast((move) => move.type === "placement")?.point;
  const isPreviewCurrent =
    colorToPlace !== undefined && preview?.moveCount === moves.length;
  const previewedPoint = isPreviewCurrent ? preview?.point : undefined;

  const stoneAt = (point: Point) =>
    stones.find((stone) => isSamePoint(stone.point, point))?.color;
  const surroundedBy = (point: Point) =>
    (["black", "white"] as const).find((color) =>
      score?.[color].surroundedPoints.some((surrounded) =>
        isSamePoint(surrounded, point),
      ),
    );
  const isIn = (points: Point[] | undefined, point: Point) =>
    points?.some((listed) => isSamePoint(listed, point)) ?? false;
  const isPreviewed = (point: Point) =>
    previewedPoint !== undefined && isSamePoint(previewedPoint, point);

  function choose(point: Point) {
    const isTouch = pressedWith.current === "touch";
    pressedWith.current = undefined;
    const needsPreview = colorToPlace && !stoneAt(point) && !isPreviewed(point);
    if (isTouch && needsPreview) {
      setPreview({ point, moveCount: moves.length });
      return;
    }
    setPreview(undefined);
    onChoose(point);
  }

  return (
    <>
      <StoneShading />
      <div
        className="wood grid w-full rounded-md p-1"
        style={{ gridTemplateColumns: `repeat(${boardSize}, 1fr)` }}
        onPointerDown={({ pointerType }) => {
          pressedWith.current = pointerType;
        }}
      >
        {allPoints(boardSize).map((point) => (
          <BoardPoint
            key={`${point.column}-${point.row}`}
            point={point}
            boardSize={boardSize}
            stone={stoneAt(point)}
            surroundedBy={surroundedBy(point)}
            isMarkedDead={isIn(markedDead, point)}
            stoneBeforeScoring={
              stonesBeforeScoring.find((stone) =>
                isSamePoint(stone.point, point),
              )?.color
            }
            isLastPlaced={
              lastPoint !== undefined && isSamePoint(lastPoint, point)
            }
            colorToPlace={colorToPlace}
            isPreviewed={isPreviewed(point)}
            onChoose={choose}
          />
        ))}
      </div>
      {previewedPoint && (
        <Message>Tap the same Point again to place your Stone.</Message>
      )}
    </>
  );
}

interface BoardPointProps {
  point: Point;
  boardSize: number;
  stone?: Color;
  surroundedBy?: Color;
  isMarkedDead: boolean;
  stoneBeforeScoring?: Color;
  isLastPlaced: boolean;
  colorToPlace?: Color;
  isPreviewed: boolean;
  onChoose: (point: Point) => void;
}

function BoardPoint({
  point,
  boardSize,
  stone,
  surroundedBy,
  isMarkedDead,
  stoneBeforeScoring,
  isLastPlaced,
  colorToPlace,
  isPreviewed,
  onChoose,
}: BoardPointProps) {
  const { column, row } = point;
  const removedLabel = stoneBeforeScoring
    ? `dead ${stoneBeforeScoring} stone`
    : "empty";
  const contents = stone ? `${stone} stone` : removedLabel;
  const markedDeadLabel = stone && isMarkedDead ? ", marked dead" : "";
  const lastPlacedLabel = stone && isLastPlaced ? ", last placed" : "";
  const countsTowardLabel = surroundedBy
    ? `, counts toward ${COLOR_NAMES[surroundedBy]}`
    : "";
  const isStarPoint = STAR_POINTS_BY_BOARD_SIZE[boardSize]?.some((starPoint) =>
    isSamePoint(starPoint, point),
  );
  const isFirst = (position: number) => position === 1;
  const isLast = (position: number) => position === boardSize;

  return (
    <button
      type="button"
      aria-label={`Column ${column}, row ${row}, ${contents}${lastPlacedLabel}${markedDeadLabel}${countsTowardLabel}`}
      className="group aspect-square cursor-pointer focus-visible:outline-2 focus-visible:outline-focus"
      onClick={() => onChoose(point)}
    >
      <svg
        viewBox="0 0 2 2"
        aria-hidden="true"
        className="size-full overflow-visible"
      >
        <g className="stroke-board-line stroke-[0.05] [shape-rendering:crispEdges]">
          <line
            x1={isFirst(column) ? 1 : LINE_START}
            x2={isLast(column) ? 1 : LINE_END}
            y1={1}
            y2={1}
          />
          <line
            x1={1}
            x2={1}
            y1={isFirst(row) ? 1 : LINE_START}
            y2={isLast(row) ? 1 : LINE_END}
          />
        </g>
        {isStarPoint && (
          <circle
            data-testid="star-point"
            cx={1}
            cy={1}
            r={0.15}
            className="fill-board-line"
          />
        )}
        {surroundedBy && (
          <rect
            data-testid="surrounded-mark"
            data-color={surroundedBy}
            x={0.7}
            y={0.7}
            width={0.6}
            height={0.6}
            fill={SURROUNDED_MARK_FILLS[surroundedBy]}
            className="stroke-board-line stroke-[0.05]"
          />
        )}
        {stone && (
          <>
            <circle
              cx={1.05}
              cy={1.08}
              r={0.9}
              className="fill-black opacity-25"
            />
            <circle cx={1} cy={1} r={0.92} fill={STONE_FILLS[stone]} />
          </>
        )}
        {!stone && stoneBeforeScoring && (
          <circle
            data-testid="removed-dead-stone"
            cx={1}
            cy={1}
            r={0.92}
            fill={STONE_FILLS[stoneBeforeScoring]}
            className="opacity-40"
          />
        )}
        {stone && isMarkedDead && (
          <g
            data-testid="dead-mark"
            stroke={MARK_COLORS[stone]}
            strokeWidth={0.16}
            strokeLinecap="round"
          >
            <line x1={0.6} y1={0.6} x2={1.4} y2={1.4} />
            <line x1={1.4} y1={0.6} x2={0.6} y2={1.4} />
          </g>
        )}
        {!stone && colorToPlace && (
          <circle
            data-testid="preview"
            cx={1}
            cy={1}
            r={0.92}
            fill={STONE_FILLS[colorToPlace]}
            className={
              isPreviewed ? "opacity-55" : "opacity-0 group-hover:opacity-55"
            }
          />
        )}
        {stone && isLastPlaced && !isMarkedDead && (
          <circle
            data-testid="last-placed-mark"
            cx={1}
            cy={1}
            r={0.3}
            fill={MARK_COLORS[stone]}
          />
        )}
      </svg>
    </button>
  );
}

function StoneShading() {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <defs>
        <radialGradient id="black-stone" cx="34%" cy="28%" r="75%">
          <stop offset="0%" stopColor="#77736f" />
          <stop offset="45%" stopColor="#2b2826" />
          <stop offset="85%" stopColor="#0e0d0c" />
        </radialGradient>
        <radialGradient id="white-stone" cx="34%" cy="28%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#f4f2ed" />
          <stop offset="100%" stopColor="#cfcac1" />
        </radialGradient>
      </defs>
    </svg>
  );
}
