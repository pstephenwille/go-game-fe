import { Button } from "@heroui/react";
import { Message } from "../message.tsx";
import type { Move } from "../services/gameplay.ts";
import { COLOR_NAMES } from "./color-names.ts";
import type { Replay } from "./use-replay.ts";

const STONELESS_MOVES: Record<Exclude<Move["type"], "placement">, string> = {
  pass: "passed",
  resignation: "resigned",
  "dead-stone-proposal": "proposed the Dead Stones",
  acceptance: "accepted the Dead Stones",
  dispute: "disputed the Dead Stones",
};

function describeStonelessMove(move: Move | undefined): string | undefined {
  if (!move || move.type === "placement") return undefined;
  return `${COLOR_NAMES[move.color]} ${STONELESS_MOVES[move.type]}.`;
}

export function ReplayControls({ replay }: { replay: Replay }) {
  const { shownGame, moveNumber, moveCount, isAtLatestMove, hasNewMove, goTo } =
    replay;
  if (moveCount === 0) return undefined;
  const stonelessMove = describeStonelessMove(shownGame.moves.at(-1));
  const isAtFirstMove = moveNumber === 1;
  const steps = [
    { name: "First", target: 1, isDisabled: isAtFirstMove },
    { name: "Back", target: moveNumber - 1, isDisabled: isAtFirstMove },
    { name: "Forward", target: moveNumber + 1, isDisabled: isAtLatestMove },
    { name: "Latest", target: moveCount, isDisabled: isAtLatestMove },
  ];
  return (
    <fieldset aria-label="Replay" className="flex min-w-0 flex-col gap-2">
      <p className="text-muted">
        <span>{`Move ${moveNumber} of ${moveCount}`}</span>
        {stonelessMove && <span className="ml-2">{stonelessMove}</span>}
      </p>
      <div className="flex max-w-xs flex-wrap gap-1">
        {steps.map(({ name, target, isDisabled }) => (
          <Button
            key={name}
            size="sm"
            variant="secondary"
            className="flex-auto px-1.5 text-sm!"
            isDisabled={isDisabled}
            onPress={() => goTo(target)}
          >
            {name}
          </Button>
        ))}
      </div>
      {hasNewMove && <Message>There's a new Move.</Message>}
    </fieldset>
  );
}
