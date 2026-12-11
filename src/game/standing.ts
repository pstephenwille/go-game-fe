import type { Engine, GameEnd, Score } from "@pstephenwille/go-game-engine";
import type { GameRecord } from "../services/gameplay.ts";
import type { Color } from "../services/players.ts";
import { colorToMove } from "./describe-game.ts";

export interface Standing {
  myColor: Color;
  gameEnd?: GameEnd;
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
  const score = gameEnd?.reason === "passes" ? engine.score(game) : undefined;
  const isMyTurn = !gameEnd && myColor === colorToMove(game);
  return { myColor, gameEnd, score, isMyTurn };
}
