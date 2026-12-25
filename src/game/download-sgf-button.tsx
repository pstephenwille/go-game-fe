import { Button } from "@heroui/react";
import type { Engine } from "@pstephenwille/go-game-engine";
import { usePlayer } from "../profile/use-player.ts";
import type { GameRecord } from "../services/gameplay.ts";
import { dateStarted, writeSgf } from "./write-sgf.ts";

function saveFile(fileName: string, content: string): void {
  const file = new Blob([content], { type: "application/x-go-sgf" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}

interface DownloadSgfButtonProps {
  engine: Engine;
  endedGame: GameRecord;
}

export function DownloadSgfButton({
  engine,
  endedGame,
}: DownloadSgfButtonProps) {
  const black = usePlayer(endedGame.blackPlayerId);
  const white = usePlayer(endedGame.whitePlayerId);

  function download() {
    const playerNames = {
      black: black.data?.playerName,
      white: white.data?.playerName,
    };
    saveFile(
      `go-game-${dateStarted(endedGame)}.sgf`,
      writeSgf(engine, endedGame, playerNames),
    );
  }

  return (
    <div>
      <Button
        variant="secondary"
        isDisabled={black.isPending || white.isPending}
        onPress={download}
      >
        Download SGF
      </Button>
    </div>
  );
}
