"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { Send, Square } from "lucide-react";
import { clsx } from "clsx";

interface InputBarProps {
  onSend: (message: string) => void;
  onStop: () => void;
  isStreaming: boolean;
}

export function InputBar({ onSend, onStop, isStreaming }: InputBarProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // ── Auto-resize textarea ──────────────────────────────────────────────
  const adjustHeight = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  // ── Submit ────────────────────────────────────────────────────────────
  const handleSubmit = useCallback(() => {
    if (!value.trim() || isStreaming) return;
    onSend(value.trim());
    setValue("");
    // Reset textarea height
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  }, [value, isStreaming, onSend]);

  // ── Keyboard shortcuts ────────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const canSend = value.trim().length > 0 && !isStreaming;

  return (
    <div className="flex-shrink-0 border-t border-zinc-800/80 bg-zinc-950 px-4 py-4">
      <div className="max-w-3xl mx-auto">
        {/* Input container */}
        <div
          className={clsx(
            "flex items-end gap-3 rounded-2xl px-4 py-3 transition-all duration-200",
            "bg-zinc-800/70 border",
            "focus-within:border-zinc-600 focus-within:bg-zinc-800",
            "border-zinc-700/50"
          )}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            placeholder="Ask Devis anything… (Enter to send, Shift+Enter for newline)"
            rows={1}
            className={clsx(
              "flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-600",
              "text-sm resize-none outline-none leading-relaxed",
              "disabled:opacity-50",
              "max-h-[200px] min-h-[24px]"
            )}
          />

          {/* Stop / Send button */}
          {isStreaming ? (
            <button
              onClick={onStop}
              title="Stop generating"
              className="flex-shrink-0 w-8 h-8 rounded-lg bg-zinc-600 hover:bg-zinc-500 flex items-center justify-center transition-colors duration-150"
            >
              <Square className="w-3.5 h-3.5 text-zinc-100 fill-zinc-100" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!canSend}
              title="Send message"
              className={clsx(
                "flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-150",
                canSend
                  ? "bg-violet-600 hover:bg-violet-500 shadow-md shadow-violet-900/30"
                  : "bg-zinc-700 opacity-40 cursor-not-allowed"
              )}
            >
              <Send className="w-3.5 h-3.5 text-white" />
            </button>
          )}
        </div>

        {/* Disclaimer */}
        <p className="text-center text-[11px] text-zinc-700 mt-2">
          Devis may make mistakes. Verify important information independently.
        </p>
      </div>
    </div>
  );
}
