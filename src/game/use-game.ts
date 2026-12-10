import { useEffect, useMemo, useState } from "react";
import { useServices } from "../services/services.ts";
import { GameFollower, type GameView } from "./game-follower.ts";

const LOADING: GameView = { isReconnecting: false };

export function useGame(gameId: string) {
  const { gameplay } = useServices();
  const [view, setView] = useState(LOADING);
  const follower = useMemo(
    () => new GameFollower(gameplay, gameId, setView),
    [gameplay, gameId],
  );

  useEffect(() => {
    setView(LOADING);
    void follower.follow();
    return () => follower.stop();
  }, [follower]);

  return { ...view, follower };
}
