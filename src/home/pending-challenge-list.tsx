import { useQuery } from "@tanstack/react-query";
import { useId } from "react";
import { ChallengeLink } from "../challenges/challenge-link.tsx";
import { boardSizeName } from "../game/board-size-name.ts";
import { Message } from "../message.tsx";
import type { PendingChallenge } from "../services/players.ts";
import { retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";

const createdFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function PendingChallengeList() {
  const headingId = useId();
  const { players } = useServices();
  const { data: challenges, isError } = useQuery({
    queryKey: ["pending-challenges"],
    queryFn: () => players.listPendingChallenges(),
    retry: retryUnlessRefused,
  });

  return (
    <section aria-labelledby={headingId} className="flex w-full flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold">
        Pending Challenges
      </h2>
      <PendingChallengesContent
        challenges={challenges}
        isError={isError}
        headingId={headingId}
      />
    </section>
  );
}

interface ContentProps {
  challenges: PendingChallenge[] | undefined;
  isError: boolean;
  headingId: string;
}

function PendingChallengesContent({
  challenges,
  isError,
  headingId,
}: ContentProps) {
  if (challenges?.length === 0) {
    return <Message>You have no pending Challenges.</Message>;
  }
  if (challenges) {
    return (
      <ul aria-labelledby={headingId} className="flex w-full flex-col gap-3">
        {challenges.map((challenge) => (
          <ListedChallenge key={challenge.challengeId} {...challenge} />
        ))}
      </ul>
    );
  }
  if (isError) {
    return (
      <Message>Your Pending Challenges didn't load. Reload the page.</Message>
    );
  }
  return <Message>Loading…</Message>;
}

function ListedChallenge({
  challengeId,
  boardSize,
  createdAt,
}: PendingChallenge) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-border bg-surface px-4 py-3">
      <div className="flex flex-wrap justify-between gap-x-6 gap-y-1">
        <span className="text-lg font-semibold">
          {boardSizeName(boardSize)}
        </span>
        <time dateTime={createdAt} className="text-muted">
          {`Created ${createdFormat.format(new Date(createdAt))}`}
        </time>
      </div>
      <ChallengeLink challengeId={challengeId} />
    </li>
  );
}
