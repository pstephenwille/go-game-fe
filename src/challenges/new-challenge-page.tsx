import { Button } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Message } from "../message.tsx";
import type { BoardSize } from "../services/players.ts";
import { useServices } from "../services/services.ts";

/** Every Challenge is 9×9 until Players can choose a Board Size (go-game-domain#60). */
const BOARD_SIZE: BoardSize = 9;

/** A page of its own, so that visitors who sign in first still end up here. */
export function NewChallengePage() {
  const { players } = useServices();
  const navigate = useNavigate();
  const { mutate: createChallenge, isError } = useMutation({
    mutationFn: () => players.createChallenge(BOARD_SIZE),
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
