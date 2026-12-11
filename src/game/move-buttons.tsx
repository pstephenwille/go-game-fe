import { AlertDialog, Button } from "@heroui/react";

interface MoveButtonsProps {
  isDisabled: boolean;
  opponentName: string;
  onPass: () => void;
  onResign: () => void;
}

export function MoveButtons({
  isDisabled,
  opponentName,
  onPass,
  onResign,
}: MoveButtonsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <Button size="lg" isDisabled={isDisabled} onPress={onPass}>
          Pass
        </Button>
        <ResignButton
          isDisabled={isDisabled}
          opponentName={opponentName}
          onResign={onResign}
        />
      </div>
      <p className="text-muted">
        Before you pass, capture any Stones that can't survive. Every Stone left
        on the Board counts.
      </p>
    </div>
  );
}

interface ResignButtonProps {
  isDisabled: boolean;
  opponentName: string;
  onResign: () => void;
}

function ResignButton({
  isDisabled,
  opponentName,
  onResign,
}: ResignButtonProps) {
  return (
    <AlertDialog>
      <Button size="lg" variant="secondary" isDisabled={isDisabled}>
        Resign
      </Button>
      <AlertDialog.Backdrop isKeyboardDismissDisabled={false}>
        <AlertDialog.Container placement="center">
          <AlertDialog.Dialog>
            <AlertDialog.Header>
              <AlertDialog.Heading>Are you sure?</AlertDialog.Heading>
            </AlertDialog.Header>
            <AlertDialog.Body className="wrap-anywhere">
              {`If you resign, the Game ends and ${opponentName} wins.`}
            </AlertDialog.Body>
            <AlertDialog.Footer>
              <Button slot="close" variant="secondary">
                Keep playing
              </Button>
              <Button slot="close" variant="danger" onPress={onResign}>
                Resign
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}
