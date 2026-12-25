import type { Conversation, Message } from "./types";

/*
 * Conversation persistence (browser localStorage).
 *
 * Each conversation has its own key, so two open tabs never overwrite
 * each other's chats.
 *
 * The "devis" prefix is the app's former name. It is kept so that chats saved
 * before the rename still load.
 */
const CONVERSATION_PREFIX = "devis:conversation:";
const ACTIVE_KEY = "devis:active-conversation";
const MAX_TITLE_LENGTH = 48;

export function createConversation(firstMessage: string): Conversation {
  const now = Date.now();
  const text = firstMessage.replace(/\s+/g, " ").trim();

  return {
    // crypto.randomUUID is unavailable on plain-http LAN addresses.
    id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    title:
      text.length > MAX_TITLE_LENGTH
        ? `${text.slice(0, MAX_TITLE_LENGTH).trimEnd()}…`
        : text,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

export function sortByRecent(conversations: Conversation[]): Conversation[] {
  return [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function isConversationKey(key: string): boolean {
  return key.startsWith(CONVERSATION_PREFIX);
}

export function conversationIdFromKey(key: string): string {
  return key.slice(CONVERSATION_PREFIX.length);
}

function isMessage(value: unknown): value is Message {
  const message = value as Message | null;
  return (
    typeof message === "object" &&
    message !== null &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string"
  );
}

/** Parse a stored conversation. Returns null if the data is unusable. */
export function parseConversation(raw: string | null): Conversation | null {
  if (!raw) return null;

  try {
    const data = JSON.parse(raw);

    if (typeof data?.id !== "string" || !Array.isArray(data.messages)) {
      return null;
    }

    const createdAt = Number(data.createdAt) || 0;

    return {
      id: data.id,
      title: typeof data.title === "string" ? data.title : "Untitled chat",
      createdAt,
      updatedAt: Number(data.updatedAt) || createdAt,
      messages: data.messages
        .filter(isMessage)
        // A page closed mid-response leaves a stale streaming flag or an
        // empty placeholder behind.
        .filter((m: Message) => m.role === "user" || m.content)
        .map((m: Message) => ({ ...m, isStreaming: false })),
    };
  } catch {
    return null;
  }
}

export function loadConversations(): Conversation[] {
  try {
    const conversations: Conversation[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !isConversationKey(key)) continue;

      const conversation = parseConversation(localStorage.getItem(key));
      if (conversation) conversations.push(conversation);
    }

    return sortByRecent(conversations);
  } catch {
    return []; // Storage is blocked by the browser.
  }
}

/** Returns false when the browser refused the write (full or blocked). */
export function saveConversation(conversation: Conversation): boolean {
  try {
    localStorage.setItem(
      CONVERSATION_PREFIX + conversation.id,
      JSON.stringify(conversation)
    );
    return true;
  } catch {
    return false;
  }
}

export function deleteConversation(id: string): void {
  try {
    localStorage.removeItem(CONVERSATION_PREFIX + id);
  } catch {
    // Storage is blocked, so nothing was stored.
  }
}

export function loadActiveId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function saveActiveId(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // Not critical: the app just opens on the welcome screen.
  }
}
