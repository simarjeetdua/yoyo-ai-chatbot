"use client";

import { Bot, MessageSquare, Plus, Trash2, X, Zap } from "lucide-react";
import { clsx } from "clsx";
import type { Conversation } from "@/lib/types";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  /** Only affects small screens, where the sidebar is a drawer. */
  isOpen: boolean;
  isStreaming: boolean;
  onClose: () => void;
  onNewConversation: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export function Sidebar({
  conversations,
  activeId,
  isOpen,
  isStreaming,
  onClose,
  onNewConversation,
  onSelect,
  onDelete,
}: SidebarProps) {
  const handleDelete = (conversation: Conversation) => {
    if (window.confirm(`Delete "${conversation.title}"? This can't be undone.`)) {
      onDelete(conversation.id);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}

      <aside
        className={clsx(
          "flex-col w-64 bg-zinc-900 md:bg-zinc-900/60 border-r border-zinc-800/80 flex-shrink-0",
          "fixed inset-y-0 left-0 z-40 md:static md:flex",
          isOpen ? "flex" : "hidden"
        )}
      >
        {/* ── Brand ─────────────────────────────────── */}
        <div className="p-5 border-b border-zinc-800/60">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-900/30 flex-shrink-0">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-zinc-100 leading-tight">
                Devis AI
              </h1>
              <p className="text-xs text-zinc-500 leading-tight mt-0.5">
                Agentic AI Assistant
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Close conversations"
              className="ml-auto p-1 text-zinc-500 hover:text-zinc-200 md:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── New Conversation button ───────────────── */}
        <div className="p-3">
          <button
            onClick={onNewConversation}
            disabled={isStreaming}
            className={clsx(
              "w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl",
              "text-sm font-medium transition-all duration-200",
              "bg-violet-600/20 hover:bg-violet-600/30",
              "border border-violet-500/30 hover:border-violet-500/50",
              "text-violet-300 hover:text-violet-200",
              "disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-violet-600/20"
            )}
          >
            <Plus className="w-4 h-4" />
            New Conversation
          </button>
        </div>

        {/* ── Conversation history ─────────────────── */}
        <nav
          aria-label="Conversations"
          className="flex-1 min-h-0 overflow-y-auto px-3 py-2"
        >
          <p className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest px-2 mb-3">
            Recent chats
          </p>

          {conversations.length === 0 ? (
            <p className="px-2 text-xs text-zinc-600">
              Your conversations will appear here.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {conversations.map((conversation) => {
                const isActive = conversation.id === activeId;

                return (
                  <li
                    key={conversation.id}
                    className={clsx(
                      "group flex items-center rounded-lg transition-colors",
                      isActive
                        ? "bg-zinc-800 text-zinc-100"
                        : "text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200"
                    )}
                  >
                    <button
                      onClick={() => onSelect(conversation.id)}
                      disabled={isStreaming}
                      aria-current={isActive ? "page" : undefined}
                      title={conversation.title}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left text-xs disabled:cursor-not-allowed"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-violet-500/70 flex-shrink-0" />
                      <span className="truncate">{conversation.title}</span>
                    </button>
                    <button
                      onClick={() => handleDelete(conversation)}
                      disabled={isStreaming}
                      aria-label={`Delete ${conversation.title}`}
                      className="p-2 text-zinc-500 hover:text-red-400 transition md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        {/* ── Footer ───────────────────────────────── */}
        <div className="p-4 border-t border-zinc-800/60">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-3 h-3 text-violet-400 flex-shrink-0" />
            <span className="text-xs text-zinc-500">
              Mistral AI + LangChain + Tavily
            </span>
          </div>
          <p className="text-[10px] text-zinc-700 pl-5">
            Responses may be inaccurate.
          </p>
        </div>
      </aside>
    </>
  );
}
