import { Button, Input, Label, TextField } from "@heroui/react";
import { type FormEvent, useState } from "react";
import { isProblem } from "../services/request.ts";
import { useChoosePlayerName } from "./use-player.ts";

const MAX_NAME_LENGTH = 30;
const NAME_RULES =
  "Use 6 to 30 letters, numbers or periods. A period can't come first, last or right after another.";

interface PlayerNameFormProps {
  currentName: string;
}

export function PlayerNameForm({ currentName }: PlayerNameFormProps) {
  const [name, setName] = useState(currentName);
  const { mutate, reset, isPending, isSuccess, error } = useChoosePlayerName();
  const nameToSave = name.trim();
  const isRejected = isProblem(error, "invalid-player-name");

  function edit(edited: string) {
    setName(edited);
    reset();
  }

  function save(event: FormEvent) {
    event.preventDefault();
    setName(nameToSave);
    mutate(nameToSave);
  }

  return (
    <form
      onSubmit={save}
      className="flex w-full max-w-md flex-col items-start gap-3"
    >
      <TextField
        className="w-full"
        value={name}
        onChange={edit}
        maxLength={MAX_NAME_LENGTH}
        isInvalid={isRejected}
        autoComplete="nickname"
      >
        <Label>Player Name</Label>
        <Input autoCapitalize="none" spellCheck={false} />
      </TextField>
      <p className="text-muted">Other Players see this name.</p>
      {!isRejected && <p className="text-muted">{NAME_RULES}</p>}
      <Button type="submit" size="lg" isDisabled={!nameToSave || isPending}>
        Save
      </Button>
      <p role="status">
        {isSuccess && "Saved."}
        {isRejected && `That name can't be used. ${NAME_RULES}`}
        {error && !isRejected && "That didn't work. Try again."}
      </p>
    </form>
  );
}
