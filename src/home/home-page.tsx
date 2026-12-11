import { ChallengeButton } from "../challenges/challenge-button.tsx";
import { GameList } from "./game-list.tsx";
import { NameInvitation } from "./name-invitation.tsx";

export function HomePage() {
  return (
    <>
      <NameInvitation />
      <div className="flex w-full flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">Your Games</h1>
        <ChallengeButton />
      </div>
      <GameList />
    </>
  );
}
