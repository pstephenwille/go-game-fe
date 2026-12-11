import type { GameEnd } from "@pstephenwille/go-game-engine";
import type { GameRecord } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";

export function colorToMove({ moves }: GameRecord): Color {
  return moves.length % 2 === 0 ? "black" : "white";
}

export function describeGame(
  game: GameRecord,
  gameEnd: GameEnd | undefined,
  myColor: Color,
): string {
  return gameEnd
    ? describeGameEnd(gameEnd, myColor)
    : describeTurn(game, myColor);
}

function describeGameEnd(gameEnd: GameEnd, myColor: Color): string {
  if (gameEnd.reason === "passes") {
    return "Both Players passed. The Game has ended.";
  }
  return gameEnd.resignedColor === myColor
    ? "You resigned. Your opponent won."
    : "Your opponent resigned. You won!";
}

function describeTurn(game: GameRecord, myColor: Color): string {
  const isMyTurn = myColor === colorToMove(game);
  const turn = isMyTurn ? "It's your turn." : "It's your opponent's turn.";
  if (game.moves.at(-1)?.type !== "pass") return turn;
  return `${isMyTurn ? "Your opponent passed." : "You passed."} ${turn}`;
}
