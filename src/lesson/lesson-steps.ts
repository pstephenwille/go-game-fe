import type { Move, Point } from "@pstephenwille/go-game-engine";

export interface LessonStep {
  instruction: string;
  /** The Moves that set up the Board, after which it's Black's Turn. */
  setup: Move[];
  rightPoints: Point[];
  success: string;
  hint: string;
}

const PASS: Move = { type: "pass" };

function placeAt(column: number, row: number): Move {
  return { type: "placement", point: { column, row } };
}

export const LESSON_STEPS: LessonStep[] = [
  {
    instruction:
      "The empty Points next to a Stone along the lines are its Liberties. This one has four. Place a Black Stone on one of them.",
    setup: [PASS, placeAt(5, 5)],
    rightPoints: [
      { column: 5, row: 4 },
      { column: 4, row: 5 },
      { column: 6, row: 5 },
      { column: 5, row: 6 },
    ],
    success: "Now it has three.",
    hint: "That Point isn't next to the White Stone along a line. Try again.",
  },
  {
    instruction:
      "This White Stone has one Liberty left. Take its last Liberty.",
    setup: [
      placeAt(4, 5),
      placeAt(5, 5),
      placeAt(6, 5),
      PASS,
      placeAt(5, 4),
      PASS,
    ],
    rightPoints: [{ column: 5, row: 6 }],
    success: "You captured it.",
    hint: "That Point isn't its last Liberty. Try again.",
  },
  {
    instruction:
      "Connected Stones are captured together. These two have one Liberty left. Capture both.",
    setup: [
      placeAt(4, 5),
      placeAt(5, 5),
      placeAt(7, 5),
      placeAt(6, 5),
      placeAt(5, 4),
      PASS,
      placeAt(6, 4),
      PASS,
      placeAt(5, 6),
      PASS,
    ],
    rightPoints: [{ column: 6, row: 6 }],
    success: "You captured both.",
    hint: "That Point isn't their last Liberty. Try again.",
  },
];
