"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  conversationIdFromKey,
  createConversation,
  deleteConversation,
  isConversationKey,
  loadActiveId,
  loadConversations,
  parseConversation,
  saveActiveId,
  saveConversation,
  sortByRecent,
} from "@/lib/conversations";
import { buildMemory } from "@/lib/memory";
import type { Conversation, Message } from "@/lib/types";

import { Header } from "./Header";
import { InputBar } from "./InputBar";
import { MessageList } from "./MessageList";
import { Sidebar } from "./Sidebar";

/* How often a response is saved while it is still streaming. */
const STREAM_SAVE_INTERVAL_MS = 1000;

const NO_MESSAGES: Message[] = [];

export function ChatInterface() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const abortControllerRef = useRef<AbortController | null>(null);

  const messages =
    conversations.find((c) => c.id === activeId)?.messages ?? NO_MESSAGES;

  /*
   * Restore saved conversations. This runs after mount because
   * localStorage does not exist during server rendering.
   */
  useEffect(() => {
    const saved = loadConversations();
    const savedActiveId = loadActiveId();

    setConversations(saved);
    setActiveId(
      saved.some((c) => c.id === savedActiveId) ? savedActiveId : null
    );
    setIsLoaded(true);
  }, []);

  /*
   * Keep the list in sync with other open tabs.
   */
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null) {
        setConversations(loadConversations());
        return;
      }

      if (!isConversationKey(event.key)) {
        return;
      }

      const id = conversationIdFromKey(event.key);
      const updated = parseConversation(event.newValue);

      setConversations((previous) => {
        const others = previous.filter((c) => c.id !== id);
        return updated ? sortByRecent([updated, ...others]) : others;
      });
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const selectConversation = useCallback((id: string | null) => {
    setActiveId(id);
    saveActiveId(id);
    setIsSidebarOpen(false);
  }, []);

  /*
   * Stop the current AI response
   */
  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsStreaming(false);
    setIsSearching(false);
    setSearchQuery("");
  }, []);

  /*
   * Send a message to the AI agent
   */
  const sendMessage = useCallback(
    async (content: string) => {
      const trimmedContent = content.trim();

      if (!trimmedContent || isStreaming) {
        return;
      }

      const existing = conversations.find((c) => c.id === activeId);
      const base = existing ?? createConversation(trimmedContent);

      const history: Message[] = [
        ...base.messages,
        { role: "user", content: trimmedContent },
      ];

      let aiContent = "";
      let lastSavedAt = 0;
      let failureNotice = "Sorry, something went wrong. Please try again.";

      /*
       * Show the assistant's reply in this conversation and save it.
       * While streaming, saves are throttled.
       */
      const updateReply = (reply: Message) => {
        const now = Date.now();
        const conversation: Conversation = {
          ...base,
          updatedAt: now,
          messages:
            reply.content || reply.isStreaming ? [...history, reply] : history,
        };

        setConversations((previous) => [
          conversation,
          ...previous.filter((c) => c.id !== conversation.id),
        ]);

        if (
          !reply.isStreaming ||
          now - lastSavedAt >= STREAM_SAVE_INTERVAL_MS
        ) {
          lastSavedAt = now;
          setSaveFailed(!saveConversation(conversation));
        }
      };

      updateReply({ role: "assistant", content: "", isStreaming: true });
      selectConversation(base.id);

      setIsStreaming(true);
      setIsSearching(false);
      setSearchQuery("");

      const controller = new AbortController();

      abortControllerRef.current = controller;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            // Failure notices are not part of the real conversation.
            messages: history
              .filter((m) => !m.isError)
              .map(({ role, content }) => ({ role, content })),
            memory: buildMemory(conversations, base.id, trimmedContent),
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errorMessage = `Request failed with status ${response.status}`;

          try {
            const errorData = await response.json();

            if (errorData?.error) {
              errorMessage = errorData.error;

              // Tell the user when they have hit the rate limit.
              if (response.status === 429) {
                failureNotice = errorData.error;
              }
            }
          } catch {
            // Response was not JSON.
          }

          throw new Error(errorMessage);
        }

        if (!response.body) {
          throw new Error("The server returned an empty response.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");

        let buffer = "";

        /*
         * Process an individual Server-Sent Event line.
         */
        const processLine = (line: string) => {
          const trimmedLine = line.trim();

          if (!trimmedLine.startsWith("data:")) {
            return;
          }

          const rawData = trimmedLine.slice(5).trim();

          if (!rawData) {
            return;
          }

          let data: {
            type?: string;
            text?: string;
            query?: string;
            message?: string;
          };

          try {
            data = JSON.parse(rawData);
          } catch {
            console.warn("Could not parse SSE event:", rawData);
            return;
          }

          /*
           * AI text token
           */
          if (data.type === "token") {
            const token = data.text ?? "";

            if (!token) {
              return;
            }

            aiContent += token;

            setIsSearching(false);
            setSearchQuery("");

            updateReply({
              role: "assistant",
              content: aiContent,
              isStreaming: true,
            });

            return;
          }

          /*
           * Tavily web search started
           */
          if (data.type === "tool_call") {
            setIsSearching(true);
            setSearchQuery(data.query ?? "Searching the web...");

            return;
          }

          /*
           * Tavily web search finished
           */
          if (data.type === "tool_done") {
            setIsSearching(false);
            setSearchQuery("");

            return;
          }

          /*
           * Backend error
           */
          if (data.type === "error") {
            throw new Error(
              data.message ?? "An error occurred while generating the response."
            );
          }

          /*
           * Stream completed
           */
          if (data.type === "done") {
            setIsSearching(false);
            setSearchQuery("");
          }
        };

        /*
         * Read the streaming response.
         */
        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            break;
          }

          buffer += decoder.decode(value, {
            stream: true,
          });

          const lines = buffer.split("\n");

          /*
           * Keep the last incomplete line in the buffer.
           */
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            processLine(line);
          }
        }

        /*
         * Flush any remaining decoder content.
         */
        buffer += decoder.decode();

        if (buffer.trim()) {
          const remainingLines = buffer.split("\n");

          for (const line of remainingLines) {
            processLine(line);
          }
        }

        /*
         * Mark the assistant message as complete.
         */
        if (aiContent.trim()) {
          updateReply({ role: "assistant", content: aiContent.trim() });
        } else {
          updateReply({
            role: "assistant",
            content: "I couldn't generate a response. Please try again.",
            isError: true,
          });
        }
      } catch (error) {
        /*
         * User pressed Stop: keep whatever was generated so far.
         */
        if (error instanceof Error && error.name === "AbortError") {
          updateReply({ role: "assistant", content: aiContent });
          return;
        }

        /*
         * Actual API/network error.
         */
        console.error("Yoyo AI error:", error);

        updateReply({
          role: "assistant",
          content: failureNotice,
          isError: true,
        });
      } finally {
        abortControllerRef.current = null;

        setIsStreaming(false);
        setIsSearching(false);
        setSearchQuery("");
      }
    },
    [conversations, activeId, isStreaming, selectConversation]
  );

  /*
   * Delete a saved conversation.
   */
  const removeConversation = useCallback(
    (id: string) => {
      deleteConversation(id);
      setConversations((previous) => previous.filter((c) => c.id !== id));

      if (id === activeId) {
        setActiveId(null);
        saveActiveId(null);
      }
    },
    [activeId]
  );

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-zinc-100">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        isOpen={isSidebarOpen}
        isStreaming={isStreaming}
        onClose={() => setIsSidebarOpen(false)}
        onNewConversation={() => selectConversation(null)}
        onSelect={selectConversation}
        onDelete={removeConversation}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenSidebar={() => setIsSidebarOpen(true)} />

        {saveFailed && (
          <p
            role="alert"
            className="border-b border-amber-700/40 bg-amber-950/40 px-5 py-2 text-xs text-amber-300"
          >
            This chat could not be saved: your browser&apos;s storage is full or
            blocked. Delete old conversations to free up space.
          </p>
        )}

        {isLoaded ? (
          <MessageList
            key={activeId ?? "new"}
            messages={messages}
            isSearching={isSearching}
            searchQuery={searchQuery}
            onSendPrompt={sendMessage}
          />
        ) : (
          <div className="flex-1" />
        )}

        <InputBar
          onSend={sendMessage}
          onStop={stopStreaming}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
}

export default ChatInterface;
