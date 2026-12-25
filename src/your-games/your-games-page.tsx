import { ChallengeButton } from "../challenges/challenge-button.tsx";
import { GameLists } from "./game-lists.tsx";
import { NameInvitation } from "./name-invitation.tsx";
import { NotificationInvitation } from "./notification-invitation.tsx";
import { PendingChallengeList } from "./pending-challenge-list.tsx";
import { WaitingRematchList } from "./waiting-rematch-list.tsx";

export function YourGamesPage() {
  return (
    <>
      <NameInvitation />
      <NotificationInvitation />
      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Your Games</h1>
        <ChallengeButton />
      </div>
      <WaitingRematchList />
      <PendingChallengeList />
      <GameLists />
    </>
  );
}
