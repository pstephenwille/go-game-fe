import { AlertDialog, Button } from "@heroui/react";

interface MoveButtonsProps {
  isDisabled: boolean;
  onPass: () => void;
  onResign: () => void;
}

export function MoveButtons({
  isDisabled,
  onPass,
  onResign,
}: MoveButtonsProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3">
        <Button size="lg" isDisabled={isDisabled} onPress={onPass}>
          Pass
        </Button>
        <ResignButton isDisabled={isDisabled} onResign={onResign} />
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
  onResign: () => void;
}

function ResignButton({ isDisabled, onResign }: ResignButtonProps) {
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
            <AlertDialog.Body>
              If you resign, the Game ends and your opponent wins.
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
