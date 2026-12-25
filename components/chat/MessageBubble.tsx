"use client";

import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import type { Components } from "react-markdown";
import { Bot, Globe } from "lucide-react";
import type { Message } from "@/lib/types";

interface MessageBubbleProps {
  message: Message;
  isSearching?: boolean;
  searchQuery?: string;
}

// ── Custom markdown components (dark-themed) ─────────────────────────────────
const markdownComponents: Components = {
  // Code blocks — rendered inside <pre>
  pre({ children }) {
    return (
      <pre className="bg-zinc-900 border border-zinc-700/50 rounded-xl overflow-x-auto p-4 my-3 text-sm font-mono">
        {children}
      </pre>
    );
  },
  // Inline code vs block code
  code({ className, children, ...props }: any) {
    const isBlock = Boolean(className);
    if (isBlock) {
      // Block code inside <pre> — let rehype-highlight handle styling
      return (
        <code className={className} {...props}>
          {children}
        </code>
      );
    }
    // Inline code
    return (
      <code
        className="bg-zinc-800 text-violet-300 px-1.5 py-0.5 rounded text-[0.85em] font-mono"
        {...props}
      >
        {children}
      </code>
    );
  },
  p({ children }) {
    return (
      <p className="mb-3 last:mb-0 text-zinc-200 leading-relaxed">{children}</p>
    );
  },
  h1({ children }) {
    return (
      <h1 className="text-xl font-bold text-zinc-100 mt-5 mb-3 first:mt-0">
        {children}
      </h1>
    );
  },
  h2({ children }) {
    return (
      <h2 className="text-lg font-bold text-zinc-100 mt-4 mb-2 first:mt-0">
        {children}
      </h2>
    );
  },
  h3({ children }) {
    return (
      <h3 className="text-base font-semibold text-zinc-200 mt-3 mb-1.5 first:mt-0">
        {children}
      </h3>
    );
  },
  ul({ children }) {
    return (
      <ul className="list-disc list-outside pl-5 mb-3 space-y-1 text-zinc-300">
        {children}
      </ul>
    );
  },
  ol({ children }) {
    return (
      <ol className="list-decimal list-outside pl-5 mb-3 space-y-1 text-zinc-300">
        {children}
      </ol>
    );
  },
  li({ children }) {
    return <li className="text-zinc-300 leading-relaxed">{children}</li>;
  },
  blockquote({ children }) {
    return (
      <blockquote className="border-l-4 border-violet-500/60 pl-4 my-3 text-zinc-400 italic">
        {children}
      </blockquote>
    );
  },
  strong({ children }) {
    return (
      <strong className="text-zinc-100 font-semibold">{children}</strong>
    );
  },
  em({ children }) {
    return <em className="text-zinc-300 italic">{children}</em>;
  },
  hr() {
    return <hr className="border-zinc-700/50 my-4" />;
  },
  a({ href, children }: any) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-violet-400 hover:text-violet-300 underline underline-offset-2 transition-colors"
      >
        {children}
      </a>
    );
  },
  table({ children }) {
    return (
      <div className="overflow-x-auto my-3">
        <table className="w-full text-sm border-collapse">{children}</table>
      </div>
    );
  },
  th({ children }) {
    return (
      <th className="border border-zinc-700 px-3 py-2 text-left font-semibold text-zinc-200 bg-zinc-800/60">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="border border-zinc-700 px-3 py-2 text-zinc-300">
        {children}
      </td>
    );
  },
};

// ── MessageBubble ─────────────────────────────────────────────────────────────
export function MessageBubble({
  message,
  isSearching,
  searchQuery,
}: MessageBubbleProps) {
  const isUser = message.role === "user";

  // ── User bubble ───────────────────────────────────────────────────────
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[78%] px-4 py-3 rounded-2xl rounded-tr-sm bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-sm leading-relaxed whitespace-pre-wrap shadow-md">
          {message.content}
        </div>
      </div>
    );
  }

  // ── AI message ───────────────────────────────────────────────────────
  const isEmpty = !message.content && message.isStreaming;

  return (
    <div className="flex gap-3 items-start">
      {/* Avatar */}
      <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-md mt-0.5">
        <Bot className="w-4 h-4 text-white" />
      </div>

      <div className="flex-1 min-w-0">
        {/* Web search indicator */}
        {isSearching && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-lg bg-violet-950/40 border border-violet-700/30 w-fit max-w-full">
            <Globe
              className="w-3.5 h-3.5 text-violet-400 flex-shrink-0"
              style={{ animation: "spin 2s linear infinite" }}
            />
            <span className="text-sm text-violet-300 truncate">
              Searching:{" "}
              <span className="text-violet-200 font-medium">
                {searchQuery || "the web…"}
              </span>
            </span>
          </div>
        )}

        {/* Thinking dots (placeholder before first token) */}
        {isEmpty && !isSearching && (
          <div className="flex items-center gap-1 py-2 h-8">
            {[0, 150, 300].map((delay) => (
              <span
                key={delay}
                className="w-2 h-2 rounded-full bg-zinc-600 animate-bounce"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>
        )}

        {/* Markdown-rendered response */}
        {message.content && (
          <div className="text-sm">
            <ReactMarkdown
              rehypePlugins={[rehypeHighlight]}
              components={markdownComponents}
            >
              {message.content}
            </ReactMarkdown>
            {/* Blinking cursor while streaming */}
            {message.isStreaming && (
              <span
                className="inline-block w-0.5 h-4 bg-violet-400 ml-0.5 align-middle"
                style={{ animation: "blink 1s step-end infinite" }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
