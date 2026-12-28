import "../src/styles.css";
import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { FakeServices, problem } from "./support/fake-services.ts";
import { openPage, openPageAs, VISITOR } from "./support/open-page.tsx";
import { useComputerScreen, usePhoneScreen } from "./support/screens.ts";

const askQuestion = "POST /questions";
const QUESTION = "Can I take back a challenge after I sent the link?";
const ANSWER = "Yes. On Your Games, press Cancel Challenge next to it.";
const LONGEST_QUESTION = 500;
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let services: FakeServices;

function signedAnswer(answer: string) {
  return { status: 200, body: { answer, signature: `signature-of-${answer}` } };
}

const helpButton = () => page.getByRole("button", { name: "Help Bot" });
const questionBox = () => page.getByLabelText("Your question");
const askButton = () => page.getByRole("button", { name: "Ask" });

async function ask(question: string): Promise<void> {
  await questionBox().fill(question);
  await askButton().click();
}

beforeEach(async () => {
  services = new FakeServices();
  services.answer(askQuestion, signedAnswer(ANSWER));
  await useComputerScreen();
});

describe("A visitor on a computer opens Help from the menu", () => {
  test("asks a question and reads Help's answer", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await ask(QUESTION);

    await expect.element(page.getByText(ANSWER)).toBeVisible();
    expect(
      services.received(askQuestion).map((request) => request.body),
    ).toEqual([{ question: QUESTION }]);
  });

  test("sees a panel with no title, which screen readers call Help Bot", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();

    await expect
      .element(page.getByRole("dialog", { name: "Help Bot" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("dialog").getByRole("heading"))
      .not.toBeInTheDocument();
  });

  test("sends no sign-in, since Help is for anyone", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await ask(QUESTION);

    await expect.element(page.getByText(ANSWER)).toBeVisible();
    expect(services.received(askQuestion)[0].authorization).toBeNull();
  });

  test("sends the same browser id with every question, so Help counts its questions apart from others at the same address", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await ask(QUESTION);
    await expect.element(page.getByText(ANSWER)).toBeVisible();
    await ask("What is Komi?");

    await expect.poll(() => services.received(askQuestion)).toHaveLength(2);
    const [first, second] = services
      .received(askQuestion)
      .map((request) => request.browserId);
    expect(first).toMatch(UUID);
    expect(second).toBe(first);
  });

  test("is told, before asking, that questions are kept for 30 days and not to include personal details", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();

    await expect
      .element(questionBox())
      .toHaveAccessibleDescription(
        "Questions and answers are kept for 30 days to improve the Help Bot. Don't include personal details.",
      );
  });

  test("can't ask until there is a question", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();

    await expect.element(askButton()).toBeDisabled();
  });

  test("can't ask a question of only spaces", async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await questionBox().fill("   ");

    await expect.element(askButton()).toBeDisabled();
  });

  test(`can't type a question longer than ${LONGEST_QUESTION} characters`, async () => {
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await questionBox().fill("a".repeat(LONGEST_QUESTION + 20));

    await expect
      .element(questionBox())
      .toHaveValue("a".repeat(LONGEST_QUESTION));
  });
});

describe("The Help Bot's reply has several sentences", () => {
  const shownReply = async (reply: string) => {
    services.answer(askQuestion, signedAnswer(reply));
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await ask(QUESTION);
    const shown = page.getByRole("listitem").getByText(reply);
    await expect.element(shown).toBeVisible();
    return shown.element();
  };

  test("shows two spaces after the period that ends each sentence", async () => {
    expect(
      await shownReply("Open Your Games. Press Cancel. Done."),
    ).toHaveProperty("innerText", "Open Your Games.  Press Cancel.  Done.");
  });

  test("shows two spaces after a question mark or an exclamation point that ends a sentence", async () => {
    expect(
      await shownReply("Changed your mind? Press Cancel. Done! Play again."),
    ).toHaveProperty(
      "innerText",
      "Changed your mind?  Press Cancel.  Done!  Play again.",
    );
  });

  test("shows one space after the number of a step in a list", async () => {
    expect(
      await shownReply("1. Open Your Games.\n2. Press Cancel."),
    ).toHaveProperty("innerText", "1. Open Your Games.\n2. Press Cancel.");
  });

  test.each([
    [
      "one space after the number of a step that is indented",
      "Do this:\n  1. Open Your Games.",
      "Do this:\n  1. Open Your Games.",
    ],
    [
      "one space after the number of a step from 10 up",
      "10. Open Your Games.",
      "10. Open Your Games.",
    ],
    [
      "two spaces after a sentence that ends with a number",
      "The limit is 20. Ask again tomorrow.",
      "The limit is 20.  Ask again tomorrow.",
    ],
    [
      "two spaces before a sentence that starts with a quotation mark",
      'It says so. "Your turn" is in the title.',
      'It says so.  "Your turn" is in the title.',
    ],
    [
      "two spaces between sentences that came with three",
      "Open Your Games.   Press Cancel.",
      "Open Your Games.  Press Cancel.",
    ],
  ])("shows %s", async (_rule, reply, shown) => {
    expect(await shownReply(reply)).toHaveProperty("innerText", shown);
  });
});

describe("A visitor types a question to Help and presses Enter", () => {
  test("asks the question, without pressing Ask", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().fill(QUESTION);

    await userEvent.keyboard("{Enter}");

    await expect.element(page.getByText(ANSWER)).toBeVisible();
    expect(
      services.received(askQuestion).map((request) => request.body),
    ).toEqual([{ question: QUESTION }]);
  });

  test("adds no new line to the question", async () => {
    services.hold(askQuestion);
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().fill(QUESTION);

    await userEvent.keyboard("{Enter}");
    await expect.poll(() => services.received(askQuestion)).toHaveLength(1);

    await expect.element(questionBox()).toHaveValue(QUESTION);
  });

  test("asks nothing before Enter is pressed", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().click();

    await userEvent.keyboard("Komi");

    await expect.element(questionBox()).toHaveValue("Komi");
    expect(services.received(askQuestion)).toHaveLength(0);
  });

  test("with Shift held down, starts a new line instead of asking", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().fill(QUESTION);

    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");

    await expect.element(questionBox()).toHaveValue(`${QUESTION}\n`);
    expect(services.received(askQuestion)).toHaveLength(0);
  });

  test("before typing a question, asks nothing", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().click();

    services.allowBadRequests = true;
    await userEvent.keyboard("{Enter}");
    await ask(QUESTION);

    await expect.element(page.getByText(ANSWER)).toBeVisible();
    expect(
      services.received(askQuestion).map((request) => request.body),
    ).toEqual([{ question: QUESTION }]);
  });

  test("again while Help is still answering, asks only once", async () => {
    const letHelpAnswer = services.hold(askQuestion);
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().fill(QUESTION);

    await userEvent.keyboard("{Enter}");
    await expect.element(askButton()).toBeDisabled();
    await userEvent.keyboard("{Enter}");
    letHelpAnswer();

    await expect.element(page.getByText(ANSWER)).toBeVisible();
    expect(services.received(askQuestion)).toHaveLength(1);
  });

  test("to choose a suggested word from an input method, such as one for Japanese, asks nothing", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await questionBox().fill(QUESTION);

    questionBox()
      .element()
      .dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          isComposing: true,
          bubbles: true,
          cancelable: true,
        }),
      );

    await expect.element(questionBox()).toHaveValue(QUESTION);
    await askButton().click();

    await expect.element(page.getByText(ANSWER)).toBeVisible();
    expect(
      services.received(askQuestion).map((request) => request.body),
    ).toEqual([{ question: QUESTION }]);
  });
});

describe("A visitor asks Help a follow-up question", () => {
  const FOLLOW_UP = "Where is that on my phone?";
  const FOLLOW_UP_ANSWER = "Press Menu, then Your Games.";

  test("sees the conversation, each question with its answer", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await ask(QUESTION);
    await expect.element(page.getByText(ANSWER)).toBeVisible();

    services.answer(askQuestion, signedAnswer(FOLLOW_UP_ANSWER));
    await ask(FOLLOW_UP);

    await expect.element(page.getByText(FOLLOW_UP_ANSWER)).toBeVisible();
    await expect.element(page.getByText(QUESTION)).toBeVisible();
    await expect.element(page.getByText(ANSWER)).toBeVisible();
  });

  test("sends the earlier question and answer back as Help signed them", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    await ask(QUESTION);
    await expect.element(page.getByText(ANSWER)).toBeVisible();

    services.answer(askQuestion, signedAnswer(FOLLOW_UP_ANSWER));
    await ask(FOLLOW_UP);
    await expect.element(page.getByText(FOLLOW_UP_ANSWER)).toBeVisible();

    expect(
      services.received(askQuestion).map((request) => request.body),
    ).toEqual([
      { question: QUESTION },
      {
        question: FOLLOW_UP,
        earlierAnswers: [
          {
            question: QUESTION,
            answer: ANSWER,
            signature: `signature-of-${ANSWER}`,
          },
        ],
      },
    ]);
  });

  test("sends only the last 5 questions and answers", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();
    for (let number = 1; number <= 6; number++) {
      services.answer(askQuestion, signedAnswer(`Answer ${number}.`));
      await ask(`Question ${number}?`);
      await expect.element(page.getByText(`Answer ${number}.`)).toBeVisible();
    }

    await ask("Question 7?");

    await expect.poll(() => services.received(askQuestion)).toHaveLength(7);
    const { earlierAnswers } = services.received(askQuestion)[6].body as {
      earlierAnswers: { question: string }[];
    };
    expect(earlierAnswers.map((earlier) => earlier.question)).toEqual([
      "Question 2?",
      "Question 3?",
      "Question 4?",
      "Question 5?",
      "Question 6?",
    ]);
  });

  test("finds the question box empty, ready for the next question", async () => {
    await openPageAs(VISITOR, "/");
    await helpButton().click();

    await ask(QUESTION);
    await expect.element(page.getByText(ANSWER)).toBeVisible();

    await expect.element(questionBox()).toHaveValue("");
  });
});

describe("A Player opens Help from the menu", () => {
  test("asks a question on any page, and reads Help's answer", async () => {
    await openPage("/profile");

    await helpButton().click();
    await ask(QUESTION);

    await expect.element(page.getByText(ANSWER)).toBeVisible();
  });
});

describe("A visitor on a phone", () => {
  test("opens Help from the menu, and reads Help's answer", async () => {
    await usePhoneScreen();
    await openPageAs(VISITOR, "/");

    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("menuitem", { name: "Help Bot" }).click();
    await ask(QUESTION);

    await expect.element(page.getByText(ANSWER)).toBeVisible();
  });
});

describe("When Help can't answer", () => {
  test("after reaching its spending limit for the month, says it is unavailable until next month", async () => {
    services.answer(askQuestion, problem(503, "help-unavailable"));
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await ask(QUESTION);

    await expect
      .element(page.getByText("The Help Bot is unavailable until next month."))
      .toBeVisible();
  });

  test("after 20 questions today, says to ask again tomorrow", async () => {
    services.answer(askQuestion, problem(429, "daily-limit-reached"));
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await ask(QUESTION);

    await expect
      .element(
        page.getByText(
          "You have asked the Help Bot 20 questions today. Ask again tomorrow.",
        ),
      )
      .toBeVisible();
  });

  test.each([
    ["not-in-english", "The Help Bot answers questions in English only."],
    ["not-plain-text", "Ask in plain words, without code or encoded text."],
  ])(
    "when it won't read the question (%s), says why",
    async (code, message) => {
      services.answer(askQuestion, problem(400, code));
      await openPageAs(VISITOR, "/");

      await helpButton().click();
      await ask(QUESTION);

      await expect.element(page.getByText(message)).toBeVisible();
    },
  );

  test("when it can't be reached, says so, and the question can be asked again", async () => {
    services.answer(askQuestion, { status: 500, body: {} });
    await openPageAs(VISITOR, "/");

    await helpButton().click();
    await ask(QUESTION);

    await expect
      .element(page.getByText("The Help Bot didn't answer. Try again."))
      .toBeVisible();
    await expect.element(askButton()).toBeEnabled();
  });
});
