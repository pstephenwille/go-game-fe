import type { GameEnd, Score } from "@pstephenwille/go-game-engine";
import type { GameRecord } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";

export function colorToMove({ moves }: GameRecord): Color {
  return moves.length % 2 === 0 ? "black" : "white";
}

export function describeGame(
  game: GameRecord,
  gameEnd: GameEnd | undefined,
  score: Score | undefined,
  myColor: Color,
): string {
  if (score) return describeWinner(score, myColor);
  if (gameEnd?.reason === "resignation") {
    return describeResignation(gameEnd.resignedColor, myColor);
  }
  return describeTurn(game, myColor);
}

function describeWinner({ winner, margin }: Score, myColor: Color): string {
  const winnerName = winner === myColor ? "You" : "Your opponent";
  return `${winnerName} won by ${margin} points.`;
}

function describeResignation(resignedColor: Color, myColor: Color): string {
  return resignedColor === myColor
    ? "You resigned. Your opponent won."
    : "Your opponent resigned. You won!";
}

function describeTurn(game: GameRecord, myColor: Color): string {
  const isMyTurn = myColor === colorToMove(game);
  const turn = isMyTurn ? "It's your turn." : "It's your opponent's turn.";
  if (game.moves.at(-1)?.type !== "pass") return turn;
  return `${isMyTurn ? "Your opponent passed." : "You passed."} ${turn}`;
}
