import {
  Button,
  Description,
  Drawer,
  Label,
  TextArea,
  TextField,
  type UseOverlayStateReturn,
} from "@heroui/react";
import { useMutation } from "@tanstack/react-query";
import { type FormEvent, type KeyboardEvent, useState } from "react";
import { type Exchange, useHelp } from "../services/help.ts";
import { ServiceProblem } from "../services/request.ts";
import { withTwoSpacesBetweenSentences } from "./sentence-spacing.ts";

const LONGEST_QUESTION = 500;
/** Help reads at most this many earlier answers with a question. */
const MOST_EARLIER_ANSWERS = 5;

interface HelpPanelProps {
  state: UseOverlayStateReturn;
}

const REFUSALS: Record<string, string> = {
  "not-in-english": "The Help Bot answers questions in English only.",
  "not-plain-text": "Ask in plain words, without code or encoded text.",
  "daily-limit-reached":
    "You have asked the Help Bot 20 questions today. Ask again tomorrow.",
  "help-unavailable": "The Help Bot is unavailable until next month.",
};

function describeFailure(error: unknown): string {
  const refusal = error instanceof ServiceProblem && REFUSALS[error.code];
  return refusal || "The Help Bot didn't answer. Try again.";
}

/** The same question and answer can be shown twice, so each gets its own id for the list. */
interface ShownExchange extends Exchange {
  shownId: string;
}

function asSent({ question, answer, signature }: ShownExchange): Exchange {
  return { question, answer, signature };
}

function submitOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
  const isChoosingSuggestedWord = event.nativeEvent.isComposing;
  if (event.key !== "Enter" || event.shiftKey || isChoosingSuggestedWord) {
    return;
  }
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

export function HelpPanel({ state }: HelpPanelProps) {
  const help = useHelp();
  const [question, setQuestion] = useState("");
  const [conversation, setConversation] = useState<ShownExchange[]>([]);
  const asking = useMutation({
    mutationFn: (asked: string) =>
      help.ask(asked, conversation.slice(-MOST_EARLIER_ANSWERS).map(asSent)),
    onSuccess: (exchange) => {
      setConversation((earlier) => [
        ...earlier,
        { ...exchange, shownId: crypto.randomUUID() },
      ]);
      setQuestion("");
    },
  });
  const questionToAsk = question.trim();
  const canAsk = questionToAsk !== "" && !asking.isPending;

  function ask(event: FormEvent) {
    event.preventDefault();
    if (!canAsk) return;
    asking.mutate(questionToAsk);
  }

  return (
    <Drawer state={state}>
      <Drawer.Backdrop>
        <Drawer.Content placement="right">
          <Drawer.Dialog aria-label="Help Bot">
            <Drawer.CloseTrigger />
            <Drawer.Body>
              <ol
                aria-label="Your questions and the Help Bot's answers"
                className="mb-4 flex flex-col gap-4"
              >
                {conversation.map((exchange) => (
                  <li key={exchange.shownId} className="flex flex-col gap-1">
                    <p className="font-medium">{exchange.question}</p>
                    <p className="whitespace-pre-wrap text-muted">
                      {withTwoSpacesBetweenSentences(exchange.answer)}
                    </p>
                  </li>
                ))}
              </ol>
              <form onSubmit={ask} className="flex flex-col items-start gap-3">
                <TextField
                  className="w-full"
                  value={question}
                  onChange={setQuestion}
                  maxLength={LONGEST_QUESTION}
                >
                  <Label>Your question</Label>
                  <TextArea rows={3} onKeyDown={submitOnEnter} />
                  <Description>
                    Questions and answers are kept for 30 days to improve the
                    Help Bot. Don't include personal details.
                  </Description>
                </TextField>
                <Button type="submit" isDisabled={!canAsk}>
                  Ask
                </Button>
              </form>
              <div role="status" className="mt-4">
                {asking.isError && describeFailure(asking.error)}
              </div>
            </Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}
