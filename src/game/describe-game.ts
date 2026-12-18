import type { Score } from "@pstephenwille/go-game-engine";
import type { GameRecord } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";
import type { Standing } from "./standing.ts";
import type { Opponent } from "./use-opponent.ts";

export function describeGame(
  game: GameRecord,
  { myColor, colorToMove, gameEnd, dueMove, score }: Standing,
  opponent: Opponent,
): string {
  if (score) return describeWinner(score, myColor, opponent);
  if (gameEnd?.reason === "resignation") {
    return describeResignation(gameEnd.resignedColor, myColor, opponent);
  }
  const isMyTurn = myColor === colorToMove;
  const lastMove = game.moves.at(-1);
  if (dueMove === "dead-stone-proposal") {
    return isMyTurn
      ? "You both passed. Choose the White Stones you think are dead."
      : `You both passed. It's ${opponent.name}'s turn to propose the Dead Stones.`;
  }
  if (dueMove === "answer" && lastMove?.type === "acceptance") {
    return isMyTurn
      ? `${opponent.nameAtStart} accepted, and marked Black Stones dead. It's your turn to accept or dispute.`
      : `You accepted, and marked Black Stones dead. It's ${opponent.name}'s turn to accept or dispute.`;
  }
  if (dueMove === "answer") {
    return isMyTurn
      ? `${opponent.nameAtStart} proposed Dead Stones. It's your turn to accept or dispute.`
      : `You proposed Dead Stones. It's ${opponent.name}'s turn to accept or dispute.`;
  }
  return describeTurn(game, myColor, isMyTurn, opponent);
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
  isMyTurn: boolean,
  opponent: Opponent,
): string {
  const turn = isMyTurn ? "It's your turn." : `It's ${opponent.name}'s turn.`;
  const lastMove = game.moves.at(-1);
  if (!lastMove) return turn;
  const mover = lastMove.color === myColor ? "You" : opponent.nameAtStart;
  if (lastMove.type === "pass") return `${mover} passed. ${turn}`;
  if (lastMove.type === "dispute") {
    return `${mover} disputed the Dead Stones. ${turn}`;
  }
  return turn;
}
