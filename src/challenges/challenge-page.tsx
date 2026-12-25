import { Button } from "@heroui/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, Navigate, useNavigate, useParams } from "@tanstack/react-router";
import { boardSizeName } from "../game/board-size-name.ts";
import { Message } from "../message.tsx";
import type { PendingChallenge } from "../services/players.ts";
import { isProblem, retryUnlessRefused } from "../services/request.ts";
import { useServices } from "../services/services.ts";
import { ChallengeLink } from "./challenge-link.tsx";

const ACCEPTANCE_CHECK_MILLISECONDS = 2000;
/** Says the same for a canceled link and one that never was, as invite links elsewhere do. */
const NO_LONGER_ACTIVE = "This Challenge link is no longer active.";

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
    return <Message>{NO_LONGER_ACTIVE}</Message>;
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
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        Send this link to your friend
      </h1>
      <ChallengeLink challengeId={challenge.challengeId} />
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
  if (isProblem(acceptance.error, "challenge-not-found")) {
    return <Message>{NO_LONGER_ACTIVE}</Message>;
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
      <p>
        New to Go?{" "}
        <Link to="/learn" target="_blank" className="font-medium underline">
          Learn to capture Stones (opens in a new tab)
        </Link>
      </p>
    </>
  );
}
