import type { GameEnd, GameRecord, Score } from "@pstephenwille/go-game-engine";
import type { Color } from "../services/players.ts";
import type { Opponent } from "./use-opponent.ts";

export function colorToMove({ moves }: GameRecord): Color {
  return moves.length % 2 === 0 ? "black" : "white";
}

export function describeGame(
  game: GameRecord,
  gameEnd: GameEnd | undefined,
  score: Score | undefined,
  myColor: Color,
  opponent: Opponent,
): string {
  if (score) return describeWinner(score, myColor, opponent);
  if (gameEnd?.reason === "resignation") {
    return describeResignation(gameEnd.resignedColor, myColor, opponent);
  }
  return describeTurn(game, myColor, opponent);
}

function describeWinner(
  { winner, margin }: Score,
  myColor: Color,
  opponent: Opponent,
): string {
  const winnerName = winner === myColor ? "You" : opponent.nameAtStart;
  return `${winnerName} won by ${margin} points.`;
}

function describeResignation(
  resignedColor: Color,
  myColor: Color,
  opponent: Opponent,
): string {
  return resignedColor === myColor
    ? `You resigned. ${opponent.nameAtStart} won.`
    : `${opponent.nameAtStart} resigned. You won!`;
}

function describeTurn(
  game: GameRecord,
  myColor: Color,
  opponent: Opponent,
): string {
  const isMyTurn = myColor === colorToMove(game);
  const turn = isMyTurn ? "It's your turn." : `It's ${opponent.name}'s turn.`;
  if (game.moves.at(-1)?.type !== "pass") return turn;
  return `${isMyTurn ? `${opponent.nameAtStart} passed.` : "You passed."} ${turn}`;
}
