import { Button } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Navigate, useNavigate, useParams } from "@tanstack/react-router";
import { boardSizeName } from "../game/board-size-name.ts";
import { Message } from "../message.tsx";
import type { PendingChallenge } from "../services/players.ts";
import { isProblem, retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";

const ACCEPTANCE_CHECK_MILLISECONDS = 2000;

export function ChallengePage() {
  const { challengeId } = useParams({
    from: "/players-only/challenges/$challengeId",
  });
  const { players, playerId } = useServices();
  const { data: challenge, error } = useQuery({
    queryKey: ["challenge", challengeId],
    queryFn: () => players.readChallenge(challengeId),
    refetchInterval: ({ state }) =>
      state.data?.status === "pending" && ACCEPTANCE_CHECK_MILLISECONDS,
    retry: retryUnlessRefused,
  });

  if (challenge?.status === "accepted") {
    const { gameId } = challenge;
    return <Navigate to="/games/$gameId" params={{ gameId }} replace />;
  }
  if (challenge?.creatorPlayerId === playerId) {
    return <WaitForFriend challenge={challenge} />;
  }
  if (challenge) return <AcceptChallenge challenge={challenge} />;
  if (isProblem(error, "not-your-challenge")) {
    return <Message>Someone else has already accepted this Challenge.</Message>;
  }
  if (isProblem(error, "challenge-not-found")) {
    return <Message>There is no such Challenge.</Message>;
  }
  if (error) {
    return <Message>The Challenge didn't load. Reload the page.</Message>;
  }
  return <Message>Loading…</Message>;
}

interface ChallengeProps {
  challenge: PendingChallenge;
}

function BoardSizeNote({ challenge }: ChallengeProps) {
  return (
    <p className="text-lg">{`A ${boardSizeName(challenge.boardSize)} Game`}</p>
  );
}

function WaitForFriend({ challenge }: ChallengeProps) {
  const { challengeId } = challenge;
  const link = `${location.origin}/challenges/${challengeId}`;
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        Send this link to your friend
      </h1>
      <div className="flex w-full max-w-xl gap-2">
        <input
          aria-label="Link for your friend"
          className="min-w-0 grow rounded-lg border border-border bg-surface px-3 py-2"
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
        />
        <Button onPress={() => navigator.clipboard.writeText(link)}>
          Copy
        </Button>
      </div>
      <BoardSizeNote challenge={challenge} />
      <Message>Waiting for your friend to accept…</Message>
    </>
  );
}

function AcceptChallenge({ challenge }: ChallengeProps) {
  const { challengeId } = challenge;
  const { players } = useServices();
  const navigate = useNavigate();
  const acceptance = useMutation({
    mutationFn: () => players.acceptChallenge(challengeId),
    onSuccess: ({ gameId }) =>
      navigate({ to: "/games/$gameId", params: { gameId }, replace: true }),
  });

  if (isProblem(acceptance.error, "challenge-already-accepted")) {
    return <Message>Someone else has already accepted this Challenge.</Message>;
  }
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        A friend has challenged you to Go
      </h1>
      <BoardSizeNote challenge={challenge} />
      <Button
        isDisabled={acceptance.isPending}
        onPress={() => acceptance.mutate()}
      >
        Accept
      </Button>
      {acceptance.isError && <Message>That didn't work. Try again.</Message>}
    </>
  );
}
