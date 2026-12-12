import { Button, Label, Radio, RadioGroup } from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { boardSizeName } from "../game/board-size-name.ts";
import { Message } from "../message.tsx";
import type { BoardSize } from "../services/players.ts";
import { useServices } from "../services/services.ts";

const BOARD_SIZES: BoardSize[] = [19, 13, 9];

/** The AGA's official size. */
const OFFICIAL_BOARD_SIZE: BoardSize = 19;

/** A page of its own, so that visitors who sign in first still end up here. */
export function NewChallengePage() {
  const { players } = useServices();
  const navigate = useNavigate();
  const [boardSize, setBoardSize] = useState(OFFICIAL_BOARD_SIZE);
  const creation = useMutation({
    mutationFn: () => players.createChallenge(boardSize),
    onSuccess: ({ challengeId }) =>
      navigate({
        to: "/challenges/$challengeId",
        params: { challengeId },
        replace: true,
      }),
  });

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">
        Challenge a friend
      </h1>
      <RadioGroup
        name="board-size"
        value={String(boardSize)}
        onChange={(value) => setBoardSize(Number(value) as BoardSize)}
      >
        <Label>Board Size</Label>
        {BOARD_SIZES.map((size) => (
          <Radio key={size} value={String(size)}>
            <Radio.Content>
              <Radio.Control>
                <Radio.Indicator />
              </Radio.Control>
              <Label>{boardSizeName(size)}</Label>
            </Radio.Content>
          </Radio>
        ))}
      </RadioGroup>
      <Button isDisabled={creation.isPending} onPress={() => creation.mutate()}>
        Create Challenge
      </Button>
      {creation.isError && <Message>That didn't work. Try again.</Message>}
    </>
  );
}
