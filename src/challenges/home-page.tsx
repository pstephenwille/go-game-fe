import { ChallengeButton } from "./challenge-button.tsx";

export function HomePage() {
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        Play Go with a friend
      </h1>
      <ChallengeButton />
    </>
  );
}
