import { Button } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Message } from "../message.tsx";
import { useServices } from "../services/services.ts";

export function HomePage() {
  const { players } = useServices();
  const navigate = useNavigate();
  const challenge = useMutation({
    mutationFn: players.createChallenge,
    onSuccess: ({ challengeId }) =>
      navigate({ to: "/challenges/$challengeId", params: { challengeId } }),
  });

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        Play Go with a friend
      </h1>
      <Button
        isDisabled={challenge.isPending}
        onPress={() => challenge.mutate()}
      >
        Challenge a friend
      </Button>
      {challenge.isError && <Message>That didn't work. Try again.</Message>}
    </>
  );
}
