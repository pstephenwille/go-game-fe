import type { PlacementProblem } from "@pstephenwille/go-game-engine";

export const PLACEMENT_PROBLEMS: Record<PlacementProblem, string> = {
  "point-occupied": "There is already a Stone on that Point.",
  "point-off-board": "That Point is not on the Board.",
  "self-capture": "That Placement would leave your Stones with no Liberties.",
  "game-ended": "The Game has ended.",
  "situational-superko": "That Placement would repeat an earlier Board.",
};
