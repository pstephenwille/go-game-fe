import { Button } from "@heroui/react";

function challengeLink(challengeId: string): string {
  return `${location.origin}/challenges/${challengeId}`;
}

export function ChallengeLink({ challengeId }: { challengeId: string }) {
  const link = challengeLink(challengeId);
  return (
    <div className="flex w-full max-w-xl gap-2">
      <input
        aria-label="Link for your friend"
        className="min-w-0 grow rounded-lg border border-border bg-surface px-3 py-2"
        readOnly
        value={link}
        onFocus={(event) => event.target.select()}
      />
      <Button onPress={() => navigator.clipboard.writeText(link)}>Copy</Button>
    </div>
  );
}
