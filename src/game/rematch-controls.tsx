import { Button } from "@heroui/react";
import type { ReactNode } from "react";
import { Message } from "../message.tsx";
import type { DeclinedRematch } from "../services/rematch.ts";
import { useServices } from "../services/services.ts";
import type { Opponent } from "./use-opponent.ts";
import { useRematch } from "./use-rematch.ts";

interface RematchControlsProps {
  endedGameId: string;
  gameEndedAt: string;
  opponent: Opponent;
}

export function RematchControls({
  endedGameId,
  gameEndedAt,
  opponent,
}: RematchControlsProps) {
  const { playerId } = useServices();
  const { latest, isSending, hasFailed, offer, accept, decline, cancel } =
    useRematch(endedGameId, gameEndedAt);
  if (!latest) return undefined;
  const { rematch } = latest;

  function nameDecliner({ opponentPlayerId }: DeclinedRematch) {
    return opponentPlayerId === playerId ? "You" : opponent.nameAtStart;
  }

  function choices(): ReactNode {
    if (rematch?.status !== "pending") {
      return (
        <>
          {rematch?.status === "declined" && (
            <Message>{`${nameDecliner(rematch)} declined a Rematch.`}</Message>
          )}
          <div>
            <Button size="lg" isDisabled={isSending} onPress={offer}>
              Rematch
            </Button>
          </div>
        </>
      );
    }
    if (rematch.creatorPlayerId === playerId) {
      return (
        <>
          <Message>{`Waiting for ${opponent.name} to answer your Rematch.`}</Message>
          <div>
            <Button
              size="lg"
              variant="secondary"
              isDisabled={isSending}
              onPress={cancel}
            >
              Cancel
            </Button>
          </div>
        </>
      );
    }
    return (
      <>
        <Message>{`${opponent.nameAtStart} offers you a Rematch.`}</Message>
        <div className="flex gap-3">
          <Button size="lg" isDisabled={isSending} onPress={accept}>
            Accept
          </Button>
          <Button
            size="lg"
            variant="secondary"
            isDisabled={isSending}
            onPress={decline}
          >
            Decline
          </Button>
        </div>
      </>
    );
  }

  return (
    <div className="wrap-anywhere flex flex-col gap-3">
      {choices()}
      {hasFailed && <Message>That didn't work. Try again.</Message>}
    </div>
  );
}
