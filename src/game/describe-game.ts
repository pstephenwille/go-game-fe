import type { GameRecord, Score } from "@pstephenwille/go-game-engine";
import type { Color } from "../services/players.ts";
import type { Standing } from "./standing.ts";
import type { Opponent } from "./use-opponent.ts";

export function colorToMove({ moves }: GameRecord): Color {
  return moves.length % 2 === 0 ? "black" : "white";
}

export function describeGame(
  game: GameRecord,
  { myColor, gameEnd, dueMove, score }: Standing,
  opponent: Opponent,
): string {
  if (score) return describeWinner(score, myColor, opponent);
  if (gameEnd?.reason === "resignation") {
    return describeResignation(gameEnd.resignedColor, myColor, opponent);
  }
  const isMyTurn = myColor === colorToMove(game);
  if (dueMove === "dead-stone-proposal") {
    return isMyTurn
      ? "You both passed. Choose the White Stones you think are dead."
      : `You both passed. It's ${opponent.name}'s turn to propose the Dead Stones.`;
  }
  if (dueMove === "answer") {
    return isMyTurn
      ? `${opponent.nameAtStart} proposed Dead Stones. It's your turn to accept or dispute.`
      : `You proposed Dead Stones. It's ${opponent.name}'s turn to accept or dispute.`;
  }
  return describeTurn(game, isMyTurn, opponent);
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
  isMyTurn: boolean,
  opponent: Opponent,
): string {
  const turn = isMyTurn ? "It's your turn." : `It's ${opponent.name}'s turn.`;
  const lastMove = game.moves.at(-1)?.type;
  if (lastMove === "pass") {
    return `${isMyTurn ? `${opponent.nameAtStart} passed.` : "You passed."} ${turn}`;
  }
  if (lastMove === "dispute") {
    return `${isMyTurn ? `${opponent.nameAtStart} disputed` : "You disputed"} the Dead Stones. ${turn}`;
  }
  return turn;
}
