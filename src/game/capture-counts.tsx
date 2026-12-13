import type { Captures } from "@pstephenwille/go-game-engine";
import type { Color } from "../services/players.ts";
import type { Opponent } from "./use-opponent.ts";

function stones(count: number): string {
  return count === 1 ? "1 Stone" : `${count} Stones`;
}

interface CaptureCountsProps {
  captures: Captures;
  myColor: Color;
  opponent: Opponent;
}

/** Kept apart from the score, which Area Scoring works out without them. */
export function CaptureCounts({
  captures,
  myColor,
  opponent,
}: CaptureCountsProps) {
  const opponentColor = myColor === "black" ? "white" : "black";
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-4 text-muted">
      <p>{`You have captured ${stones(captures[myColor])}.`}</p>
      <p>{`${opponent.nameAtStart} has captured ${stones(captures[opponentColor])}.`}</p>
      <p className="text-sm">Captured Stones are not part of the score.</p>
    </div>
  );
}
