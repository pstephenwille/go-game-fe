import { createContext, useContext } from "react";
import { ServiceProblem } from "./request.ts";

const PROBLEM_MEDIA_TYPE = "application/problem+json";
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

async function problemCode(response: Response): Promise<string | undefined> {
  const mediaType = response.headers.get("content-type")?.split(";")[0] ?? "";
  if (mediaType !== PROBLEM_MEDIA_TYPE) return undefined;
  const { code }: { code?: string } = await response.json();
  return code;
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
      const code = await problemCode(response);
      if (code) throw new ServiceProblem(code);
      throw new Error(`Help answered ${response.status}`);
    },
  };
}

export const HelpContext = createContext<Help | undefined>(undefined);

export function useHelp(): Help {
  const help = useContext(HelpContext);
  if (!help) throw new Error("Pages need a HelpContext around them");
  return help;
}
