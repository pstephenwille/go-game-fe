import type { GameRecord, Point } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";

const STAR_POINTS_BY_BOARD_SIZE: Record<number, Point[]> = {
  9: [
    { column: 3, row: 3 },
    { column: 7, row: 3 },
    { column: 5, row: 5 },
    { column: 3, row: 7 },
    { column: 7, row: 7 },
  ],
};

const STONE_COLORS: Record<Color, string> = {
  black: "fill-stone-black",
  white: "fill-stone-white",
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

interface BoardProps {
  game: GameRecord;
  onChoose: (point: Point) => void;
}

export function Board({ game: { boardSize, moves }, onChoose }: BoardProps) {
  return (
    <div
      className="grid w-full max-w-xl bg-board p-2 shadow-md"
      style={{ gridTemplateColumns: `repeat(${boardSize}, 1fr)` }}
    >
      {allPoints(boardSize).map((point) => (
        <BoardPoint
          key={`${point.column}-${point.row}`}
          point={point}
          boardSize={boardSize}
          stone={moves.find((move) => isSamePoint(move.point, point))?.color}
          onChoose={onChoose}
        />
      ))}
    </div>
  );
}

interface BoardPointProps {
  point: Point;
  boardSize: number;
  stone?: Color;
  onChoose: (point: Point) => void;
}

function BoardPoint({ point, boardSize, stone, onChoose }: BoardPointProps) {
  const { column, row } = point;
  const contents = stone ? `${stone} stone` : "empty";
  const isStarPoint = STAR_POINTS_BY_BOARD_SIZE[boardSize]?.some((starPoint) =>
    isSamePoint(starPoint, point),
  );
  const isFirst = (position: number) => position === 1;
  const isLast = (position: number) => position === boardSize;

  return (
    <button
      type="button"
      aria-label={`Column ${column}, row ${row}, ${contents}`}
      className="aspect-square cursor-pointer focus-visible:outline-2 focus-visible:outline-focus"
      onClick={() => onChoose(point)}
    >
      <svg
        viewBox="0 0 2 2"
        aria-hidden="true"
        className="size-full overflow-visible"
      >
        <g className="stroke-board-line stroke-[0.05]">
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
        {stone && (
          <circle cx={1} cy={1} r={0.92} className={STONE_COLORS[stone]} />
        )}
      </svg>
    </button>
  );
}
