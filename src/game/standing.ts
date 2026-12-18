import type {
  DueMove,
  Engine,
  GameEnd,
  Score,
} from "@pstephenwille/go-game-engine";
import type { GameRecord } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";

export interface Standing {
  myColor: Color;
  colorToMove: Color;
  gameEnd?: GameEnd;
  dueMove?: DueMove;
  score?: Score;
  isMyTurn: boolean;
}

export function readStanding(
  engine: Engine,
  game: GameRecord,
  playerId: string,
): Standing {
  const myColor = playerId === game.blackPlayerId ? "black" : "white";
  const gameEnd = engine.gameEnd(game);
  const isScored = gameEnd !== undefined && gameEnd.reason !== "resignation";
  const score = isScored ? engine.score(game) : undefined;
  const colorToMove = engine.colorToMove(game);
  const isMyTurn = !gameEnd && myColor === colorToMove;
  return {
    myColor,
    colorToMove,
    gameEnd,
    dueMove: engine.dueMove(game),
    score,
    isMyTurn,
  };
}
