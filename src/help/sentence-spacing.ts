const SPACE_BETWEEN_SENTENCES =
  /(?<!^\s*\d+)(?<sentenceEnd>[.?!]["”’')]*) +(?=["“‘'(]?[A-Z0-9])/gm;

export function withTwoSpacesBetweenSentences(reply: string): string {
  return reply.replace(SPACE_BETWEEN_SENTENCES, "$<sentenceEnd>  ");
}
