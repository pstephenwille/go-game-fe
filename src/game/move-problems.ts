import type { MoveProblem } from "@pstephenwille/go-game-engine";

export const MOVE_PROBLEMS: Record<MoveProblem, string> = {
  "point-occupied": "There is already a Stone on that Point.",
  "point-off-board": "That Point is not on the Board.",
  "self-capture": "That Placement would leave your Stones with no Liberties.",
  "game-ended": "The Game has ended.",
  "situational-superko": "That Placement would repeat an earlier Board.",
  "dead-stone-proposal-due":
    "You both passed, so propose the Dead Stones first.",
  "answer-due": "Accept or dispute the Dead Stone Proposal first.",
  "no-dead-stone-proposal-due":
    "Dead Stones are proposed only after you both pass.",
  "no-dead-stone-proposal": "There is no Dead Stone Proposal to answer.",
  "point-empty": "There is no Stone on that Point.",
  "own-stone": "Only White Stones can be proposed as dead.",
};
