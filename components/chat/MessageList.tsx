"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/lib/types";
import { MessageBubble } from "./MessageBubble";
import { Bot, Code2, Cloud, Cpu, Globe, Newspaper } from "lucide-react";

const STARTER_PROMPTS = [
  {
    icon: Code2,
    text: "Write a Dockerfile for a Node.js app",
  },
  {
    icon: Globe,
    text: "What's new in AI today?",
  },
  {
    icon: Cloud,
    text: "Explain Kubernetes ingress controllers",
  },
  {
    icon: Cpu,
    text: "How does RAG work in LLMs?",
  },
  {
    icon: Newspaper,
    text: "What are the best practices for AWS Lambda?",
  },
  {
    icon: Code2,
    text: "Compare REST vs GraphQL vs gRPC",
  },
];

interface MessageListProps {
  messages: Message[];
  isSearching: boolean;
  searchQuery: string;
  onSendPrompt: (prompt: string) => void;
}

export function MessageList({
  messages,
  isSearching,
  searchQuery,
  onSendPrompt,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when messages or searching state changes
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSearching]);

  // ── Welcome screen ────────────────────────────────────────────────────
  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-xl text-center">
          {/* Logo */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center mx-auto mb-5 shadow-xl shadow-violet-900/30">
            <Bot className="w-8 h-8 text-white" />
          </div>

          <h1 className="text-3xl font-bold text-zinc-100 mb-2">
            Hi, I&apos;m Devis
          </h1>
          <p className="text-zinc-400 text-base mb-8 leading-relaxed">
            Your Agentic AI Assistant — powered by{" "}
            <span className="text-violet-400 font-medium">Mistral AI</span>,{" "}
            <span className="text-violet-400 font-medium">LangChain</span>, and{" "}
            <span className="text-violet-400 font-medium">Tavily</span>
          </p>

          {/* Starter prompts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {STARTER_PROMPTS.map(({ icon: Icon, text }) => (
              <button
                key={text}
                onClick={() => onSendPrompt(text)}
                className="flex items-start gap-3 text-left px-4 py-3.5 rounded-xl bg-zinc-800/50 border border-zinc-700/50 text-zinc-300 text-sm hover:bg-zinc-700/50 hover:border-zinc-600/60 hover:text-zinc-100 transition-all duration-200 group"
              >
                <Icon className="w-4 h-4 mt-0.5 text-violet-500/70 group-hover:text-violet-400 flex-shrink-0 transition-colors" />
                <span className="leading-snug">{text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Chat messages ─────────────────────────────────────────────────────
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {messages.map((message, index) => (
          <div key={index} className="message-appear">
            <MessageBubble
              message={message}
              isSearching={
                isSearching &&
                index === messages.length - 1 &&
                message.role === "assistant"
              }
              searchQuery={searchQuery}
            />
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
