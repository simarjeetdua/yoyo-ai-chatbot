import type { Conversation } from "./types";

/*
 * Cross-conversation memory.
 *
 * Picks the exchanges from the user's other chats that best match the new
 * message (falling back to the most recent ones), so the assistant can
 * recall them without every past chat being sent on each request.
 */
const MAX_EXCHANGES = 12;
const MAX_USER_CHARS = 400;
const MAX_ASSISTANT_CHARS = 300;
export const MAX_MEMORY_CHARS = 8000;

const STOP_WORDS = new Set(
  (
    "the and for are but not you your yours with this that these those was were " +
    "what when where which who whom why how can could would should will did does " +
    "have has had from into about our out his her its their them they she him " +
    "please tell give want need know like just some any all more than then there " +
    "here been being also"
  ).split(" ")
);

function keywords(text: string): Set<string> {
  // Built from a string because the project compiles to a pre-ES6 target.
  const words =
    text.toLowerCase().match(new RegExp("[\\p{L}\\p{M}\\p{N}]+", "gu")) ?? [];
  return new Set(words.filter((w) => w.length > 2 && !STOP_WORDS.has(w)));
}

function clip(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

export function buildMemory(
  conversations: Conversation[],
  currentId: string,
  query: string
): string {
  const queryWords = Array.from(keywords(query));
  const exchanges: { score: number; time: number; text: string }[] = [];

  for (const conversation of conversations) {
    if (conversation.id === currentId) continue;

    const date = new Date(conversation.updatedAt).toISOString().slice(0, 10);

    conversation.messages.forEach((message, index) => {
      if (message.role !== "user") return;

      const next = conversation.messages[index + 1];
      const answer =
        next?.role === "assistant" && !next.isError ? next.content : "";
      const words = keywords(`${message.content} ${answer}`);

      exchanges.push({
        score: queryWords.filter((w) => words.has(w)).length,
        // The index keeps exchanges within one chat in order.
        time: conversation.updatedAt + index,
        text:
          `[${date}] User: ${clip(message.content, MAX_USER_CHARS)}` +
          (answer
            ? `\nAssistant: ${clip(answer, MAX_ASSISTANT_CHARS)}`
            : ""),
      });
    });
  }

  exchanges.sort((a, b) => b.score - a.score || b.time - a.time);

  const selected: typeof exchanges = [];
  let length = 0;

  for (const exchange of exchanges.slice(0, MAX_EXCHANGES)) {
    if (length + exchange.text.length + 2 > MAX_MEMORY_CHARS) break;
    selected.push(exchange);
    length += exchange.text.length + 2;
  }

  // Oldest first, so later statements read as the more current ones.
  return selected
    .sort((a, b) => a.time - b.time)
    .map((exchange) => exchange.text)
    .join("\n\n");
}
