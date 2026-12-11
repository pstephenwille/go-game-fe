import { Button } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Message } from "../message.tsx";
import { useServices } from "../services/services.ts";

/** A page of its own, so that visitors who sign in first still end up here. */
export function NewChallengePage() {
  const { players } = useServices();
  const navigate = useNavigate();
  const { mutate: createChallenge, isError } = useMutation({
    mutationFn: players.createChallenge,
    onSuccess: ({ challengeId }) =>
      navigate({
        to: "/challenges/$challengeId",
        params: { challengeId },
        replace: true,
      }),
  });
  useEffect(() => createChallenge(), [createChallenge]);

  if (!isError) return <Message>Creating your Challenge…</Message>;
  return (
    <>
      <Message>That didn't work.</Message>
      <Button onPress={() => createChallenge()}>Try again</Button>
    </>
  );
}
