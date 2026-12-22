import {
  Button,
  Drawer,
  Label,
  TextArea,
  TextField,
  type UseOverlayStateReturn,
} from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { useHelp } from "../services/help.ts";
import { ServiceProblem } from "../services/request.ts";

const LONGEST_QUESTION = 500;

interface HelpPanelProps {
  state: UseOverlayStateReturn;
}

const REFUSALS: Record<string, string> = {
  "not-in-english": "Help answers questions in English only.",
  "not-plain-text": "Ask in plain words, without code or encoded text.",
  "daily-limit-reached":
    "You have asked Help 20 questions today. Ask again tomorrow.",
  "help-unavailable": "Help is unavailable until next month.",
};

function describeFailure(error: unknown): string {
  const refusal = error instanceof ServiceProblem && REFUSALS[error.code];
  return refusal || "Help didn't answer. Try again.";
}

export function HelpPanel({ state }: HelpPanelProps) {
  const help = useHelp();
  const [question, setQuestion] = useState("");
  const asking = useMutation({
    mutationFn: (asked: string) => help.ask(asked),
  });
  const questionToAsk = question.trim();

  function ask(event: FormEvent) {
    event.preventDefault();
    asking.mutate(questionToAsk);
  }

  return (
    <Drawer state={state}>
      <Drawer.Backdrop>
        <Drawer.Content placement="right">
          <Drawer.Dialog>
            <Drawer.CloseTrigger />
            <Drawer.Header>
              <Drawer.Heading>Help</Drawer.Heading>
            </Drawer.Header>
            <Drawer.Body>
              <form onSubmit={ask} className="flex flex-col items-start gap-3">
                <TextField
                  className="w-full"
                  value={question}
                  onChange={setQuestion}
                  maxLength={LONGEST_QUESTION}
                >
                  <Label>Your question</Label>
                  <TextArea rows={3} />
                </TextField>
                <Button
                  type="submit"
                  isDisabled={!questionToAsk || asking.isPending}
                >
                  Ask
                </Button>
              </form>
              <div role="status" className="mt-4 whitespace-pre-line">
                {asking.isSuccess && asking.data}
                {asking.isError && describeFailure(asking.error)}
              </div>
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}
