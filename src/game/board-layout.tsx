import type { ReactNode } from "react";

interface BoardLayoutProps {
  heading: ReactNode;
  board: ReactNode;
  controls: ReactNode;
}

/** Puts everything beside the Board on a computer, and above and below it on a phone. */
export function BoardLayout({ heading, board, controls }: BoardLayoutProps) {
  return (
    <div className="grid w-full gap-5 lg:grid-cols-[min(40rem,calc(100dvh-9rem))_minmax(0,18rem)] lg:grid-rows-[auto_1fr] lg:justify-center lg:gap-x-14">
      <div className="wrap-anywhere px-1 lg:col-start-2 lg:pt-2">{heading}</div>
      <div className="flex w-full min-w-72 max-w-[min(40rem,calc(100dvh-9rem))] flex-col gap-4 justify-self-center lg:col-start-1 lg:row-span-2 lg:row-start-1">
        {board}
      </div>
      <div className="px-1 lg:col-start-2">{controls}</div>
    </div>
  );
}
