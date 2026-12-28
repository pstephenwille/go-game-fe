import { createContext, useContext } from "react";
import { readProblemCode, ServiceProblem } from "./request.ts";

const BROWSER_ID_KEY = "help-browser-id";

/** A question and Help's answer to it, with the signature Help needs to trust it as an earlier answer. */
export interface Exchange {
  question: string;
  answer: string;
  signature: string;
}

export interface Help {
  ask(question: string, earlierAnswers: Exchange[]): Promise<Exchange>;
}

/** A random id this browser keeps, so Help counts its questions apart from others at the same address. */
function browserId(): string {
  const kept = localStorage.getItem(BROWSER_ID_KEY);
  if (kept) return kept;
  const created = crypto.randomUUID();
  localStorage.setItem(BROWSER_ID_KEY, created);
  return created;
}

/** Help answers anyone, signed in or not, so its requests carry no identity token. */
export function createHelp(apiUrl: string): Help {
  return {
    async ask(question, earlierAnswers) {
      const response = await fetch(`${apiUrl}/questions`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "help-browser-id": browserId(),
        },
        body: JSON.stringify(
          earlierAnswers.length > 0
            ? { question, earlierAnswers }
            : { question },
        ),
      });
      if (response.ok) {
        const { answer, signature }: Omit<Exchange, "question"> =
          await response.json();
        return { question, answer, signature };
      }
      throw new ServiceProblem(await readProblemCode(response));
    },
  };
}

export const HelpContext = createContext<Help | undefined>(undefined);

export function useHelp(): Help {
  const help = useContext(HelpContext);
  if (!help) throw new Error("Pages need a HelpContext around them");
  return help;
}
