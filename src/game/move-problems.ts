import type { MoveProblem } from "@pstephenwille/go-game-engine";

export const MOVE_PROBLEMS: Record<MoveProblem, string> = {
  "point-occupied": "There is already a Stone on that Point.",
  "point-off-board": "That Point is not on the Board.",
  "self-capture": "That Placement would leave your Stones with no Liberties.",
  "game-ended": "The Game has ended.",
  "situational-superko": "That Placement would repeat an earlier Board.",
  "dead-stone-proposal-due":
    "You both passed, so propose the Dead Stones first.",
  "answer-due": "Accept or dispute the marked Stones first.",
  "no-dead-stone-proposal-due":
    "Dead Stones are proposed only after you both pass.",
  "no-candidates-to-answer": "There are no marked Stones to answer.",
  "candidates-not-allowed": "Only White marks Stones dead while accepting.",
  "point-empty": "There is no Stone on that Point.",
  "own-stone": "Only the other Player's Stones can be marked dead.",
};
