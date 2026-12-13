import { Button } from "@heroui/react";
import { ResignButton } from "./move-buttons.tsx";

interface ProposalButtonsProps {
  isDisabled: boolean;
  opponentName: string;
  onPropose: () => void;
  onResign: () => void;
}

export function ProposalButtons({
  isDisabled,
  opponentName,
  onPropose,
  onResign,
}: ProposalButtonsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <Button size="lg" isDisabled={isDisabled} onPress={onPropose}>
          Propose Dead Stones
        </Button>
        <ResignButton
          isDisabled={isDisabled}
          opponentName={opponentName}
          onResign={onResign}
        />
      </div>
      <p className="text-muted">
        Choosing a Stone chooses every Stone connected to it. Choose it again to
        clear it. If no Stone is dead, propose none.
      </p>
    </div>
  );
}

interface AnswerButtonsProps {
  isDisabled: boolean;
  opponentName: string;
  onAccept: () => void;
  onDispute: () => void;
  onResign: () => void;
}

export function AnswerButtons({
  isDisabled,
  opponentName,
  onAccept,
  onDispute,
  onResign,
}: AnswerButtonsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <Button size="lg" isDisabled={isDisabled} onPress={onAccept}>
          Accept
        </Button>
        <Button
          size="lg"
          variant="secondary"
          isDisabled={isDisabled}
          onPress={onDispute}
        >
          Dispute
        </Button>
        <ResignButton
          isDisabled={isDisabled}
          opponentName={opponentName}
          onResign={onResign}
        />
      </div>
      <p className="text-muted">
        If you accept, the marked Stones are removed and the Game is scored. If
        you dispute, the Game goes on, and once you both pass again every Stone
        left on the Board counts.
      </p>
    </div>
  );
}
