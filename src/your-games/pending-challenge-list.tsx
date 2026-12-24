import { Button } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { ChallengeLink } from "../challenges/challenge-link.tsx";
import { boardSizeName } from "../game/board-size-name.ts";
import { Message } from "../message.tsx";
import type { PendingChallenge } from "../services/players.ts";
import { retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";

const PENDING_CHALLENGES_KEY = ["pending-challenges"];

const createdFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function PendingChallengeList() {
  const headingId = useId();
  const { players } = useServices();
  const { data: challenges, isError } = useQuery({
    queryKey: PENDING_CHALLENGES_KEY,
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

/** Drops it from the list at once, because Players' list can trail a cancel by a moment. */
function useCancelChallenge(challengeId: string) {
  const { players } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => players.cancelChallenge(challengeId),
    onSuccess: () =>
      queryClient.setQueryData<PendingChallenge[]>(
        PENDING_CHALLENGES_KEY,
        (listed) =>
          listed?.filter((challenge) => challenge.challengeId !== challengeId),
      ),
  });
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
      <CancelButton challengeId={challengeId} />
    </li>
  );
}

function CancelButton({ challengeId }: { challengeId: string }) {
  const cancellation = useCancelChallenge(challengeId);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="secondary"
        isDisabled={cancellation.isPending}
        onPress={() => cancellation.mutate()}
      >
        Cancel Challenge
      </Button>
      {cancellation.isError && <Message>That didn't work. Try again.</Message>}
    </div>
  );
}
