"use client";

import { Bot, Menu, Zap } from "lucide-react";

interface HeaderProps {
  onOpenSidebar: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  return (
    <header className="flex items-center justify-between px-5 py-3 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-sm flex-shrink-0">
      {/* Branding — visible on mobile (sidebar hidden) */}
      <div className="flex items-center gap-2.5 md:hidden">
        <button
          onClick={onOpenSidebar}
          aria-label="Open conversations"
          className="p-1.5 -ml-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-md">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-bold text-zinc-100">Devis AI</span>
      </div>

      {/* Spacer for desktop — sidebar already shows branding */}
      <div className="hidden md:block" />

      {/* Model + status badge (always visible) */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700/60">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          <span className="text-xs text-zinc-400 font-mono">
            mistral-small-latest
          </span>
        </div>
        <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-zinc-900 border border-zinc-700/60">
          <Zap className="w-3 h-3 text-violet-400" />
          <span className="text-xs text-zinc-500">LangChain</span>
        </div>
      </div>
    </header>
  );
}
