import { useEffect, useEffectEvent } from "react";

/** Long enough to tell holding a key from pressing it once. */
const HOLD_DELAY_MILLISECONDS = 300;
const STEP_INTERVAL_MILLISECONDS = 60;

const STEP_OF_KEY: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

const TAKES_ARROW_KEYS =
  "input, textarea, select, [contenteditable], [role=dialog], [role=alertdialog]";

function isTakenElsewhere(event: KeyboardEvent): boolean {
  const hasModifier =
    event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
  return (
    hasModifier ||
    (event.target instanceof Element &&
      event.target.closest(TAKES_ARROW_KEYS) !== null)
  );
}

/**
 * Steps at its own steady rate while an arrow key is held, because the key
 * repeats an operating system sends start late and arrive unevenly.
 */
export function useHeldArrowKeys(onStep: (step: number) => void): void {
  const takeStep = useEffectEvent(onStep);

  useEffect(() => {
    let heldKey: string | undefined;
    let holdDelay: number | undefined;
    let stepInterval: number | undefined;

    function stop() {
      heldKey = undefined;
      window.clearTimeout(holdDelay);
      window.clearInterval(stepInterval);
    }

    function start(event: KeyboardEvent) {
      const step = STEP_OF_KEY[event.key];
      if (step === undefined || event.repeat || isTakenElsewhere(event)) return;
      stop();
      heldKey = event.key;
      takeStep(step);
      holdDelay = window.setTimeout(() => {
        stepInterval = window.setInterval(
          () => takeStep(step),
          STEP_INTERVAL_MILLISECONDS,
        );
      }, HOLD_DELAY_MILLISECONDS);
    }

    function stopWhenReleased(event: KeyboardEvent) {
      if (event.key === heldKey) stop();
    }

    window.addEventListener("keydown", start);
    window.addEventListener("keyup", stopWhenReleased);
    window.addEventListener("blur", stop);
    return () => {
      stop();
      window.removeEventListener("keydown", start);
      window.removeEventListener("keyup", stopWhenReleased);
      window.removeEventListener("blur", stop);
    };
  }, []);
}
