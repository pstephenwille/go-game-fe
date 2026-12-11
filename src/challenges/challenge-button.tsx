import { Button } from "@heroui/react";
import { useNavigate } from "@tanstack/react-router";

export function ChallengeButton() {
  const navigate = useNavigate();
  return (
    <Button size="lg" onPress={() => navigate({ to: "/challenges/new" })}>
      Challenge a friend
    </Button>
  );
}
