import { useEffect } from "react";

const YOUR_TURN_TITLE = "Your turn – Go";

/**
 * Sets `document.title` because a `<title>` element would come after the one in
 * `index.html`, and browsers show the first.
 */
export function useTurnTitle(isMyTurn: boolean): void {
  useEffect(() => {
    if (!isMyTurn) return;
    const usualTitle = document.title;
    document.title = YOUR_TURN_TITLE;
    return () => {
      document.title = usualTitle;
    };
  }, [isMyTurn]);
}
