# Yoyo AI — Agentic AI Assistant

A ChatGPT-style AI assistant built with **Next.js 14**, **Mistral AI**, **LangChain**, and **Tavily** web search. Features real-time streaming, saved conversations, memory across chats, and automatic web search tool-calling.

**[Live demo → yoyo-ai-chatbot.vercel.app](https://yoyo-ai-chatbot.vercel.app)**

![Stack](https://img.shields.io/badge/Next.js-14-black?logo=next.js) ![Mistral](https://img.shields.io/badge/Mistral_AI-mistral--small--latest-orange) ![LangChain](https://img.shields.io/badge/LangChain-Agent-green) ![Tavily](https://img.shields.io/badge/Tavily-Web_Search-blue) ![Vercel](https://img.shields.io/badge/Vercel-Ready-black?logo=vercel)

---

## Features

- **Agentic AI** — LangChain `createReactAgent` with Mistral AI (not a simple chatbot)
- **Tool Calling** — Automatically calls Tavily web search for real-time information
- **Streaming** — Responses stream token-by-token in real time via SSE
- **Saved Conversations** — Chats are stored in the browser and survive refreshes and restarts; reopen or delete them from the sidebar
- **Conversation Context** — Earlier messages are sent with every request, so follow-up questions work
- **Memory Across Chats** — Relevant excerpts from past chats are given to the assistant, so it can recall your name, projects and earlier questions
- **Search Indicator** — Live "Searching the web…" badge when Tavily fires
- **Markdown + Code** — Syntax-highlighted code blocks, tables, lists, links
- **New Conversation** — Start fresh at any time without losing previous chats
- **Rate Limiting** — 10 messages per minute and 200 per day for each visitor
- **Responsive** — Works on desktop and mobile
- **Vercel Ready** — Zero-config deployment

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| AI Model | Mistral AI (`mistral-small-latest`) |
| Agent | LangChain `createReactAgent` (LangGraph) |
| Web Search | Tavily |
| Chat Storage | Browser `localStorage` |
| Streaming | Native `ReadableStream` + SSE |
| UI | React 18 + Tailwind CSS |
| Markdown | `react-markdown` + `rehype-highlight` |
| Deployment | Vercel |

---

## Quick Start

**Prerequisites:** Node.js 20 or later, and API keys for Mistral AI and Tavily.

### 1. Clone the project

```bash
git clone https://github.com/simarjeetdua/yoyo-ai-chatbot.git
cd yoyo-ai-chatbot
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy the example file and fill in your API keys:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
MISTRAL_API_KEY=your_mistral_api_key_here
TAVILY_API_KEY=your_tavily_api_key_here
```

Get your keys:
- **Mistral AI**: https://console.mistral.ai/api-keys/
- **Tavily**: https://app.tavily.com/

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel

### Option A — Vercel CLI

```bash
npm install -g vercel
vercel --prod
```

### Option B — Vercel Dashboard

1. Push your code to GitHub
2. Import the repository at [vercel.com/new](https://vercel.com/new)
3. Add environment variables in **Settings → Environment Variables**:
   - `MISTRAL_API_KEY`
   - `TAVILY_API_KEY`
4. Click **Deploy**

> The `vercel.json` in this repo sets `maxDuration: 60` for the `/api/chat` route to support long-running AI responses.

---

## Project Structure

```
yoyo-ai-chatbot/
├── app/
│   ├── api/chat/route.ts     ← LangChain Agent + Mistral + Tavily streaming
│   ├── globals.css           ← Tailwind + highlight.js dark theme
│   ├── layout.tsx            ← Root layout
│   └── page.tsx              ← Entry point
├── components/chat/
│   ├── ChatInterface.tsx     ← Main state & stream orchestrator
│   ├── Header.tsx            ← Top bar (model badge)
│   ├── Sidebar.tsx           ← Chat history (drawer on mobile)
│   ├── MessageList.tsx       ← Welcome screen + message list
│   ├── MessageBubble.tsx     ← User/AI message rendering (markdown)
│   └── InputBar.tsx          ← Auto-resize textarea + send/stop
├── lib/
│   ├── conversations.ts      ← Save, load and delete chats
│   ├── memory.ts             ← Picks relevant excerpts from past chats
│   ├── rateLimit.ts          ← Per-visitor request limits
│   └── types.ts              ← Shared TypeScript types
├── .env.example
├── LICENSE
├── vercel.json
└── package.json
```

---

## How It Works

1. User types a message → sent to `POST /api/chat` with the conversation so far, plus relevant excerpts from past chats
2. The API reconstructs LangChain `HumanMessage` / `AIMessage` objects (matching the CLI prototype)
3. `createReactAgent` decides: answer directly, or call `web_search` (Tavily)
4. If Tavily fires → client shows "🔍 Searching the web…" badge
5. LLM tokens stream back via SSE → UI renders token-by-token
6. The conversation is saved in the browser and listed in the sidebar

---

## Memory & Privacy

- **Where chats live** — In the browser's `localStorage`. There is no database or login, so chats do not sync between browsers or devices, and clearing site data removes them.
- **What is sent** — Each request sends the current conversation (up to about 60,000 characters, newest first) and up to 12 excerpts from other chats to the `/api/chat` route, which passes them to Mistral AI. Search queries go to Tavily.
- **How excerpts are chosen** — Past exchanges are ranked by the keywords they share with the new message, then by recency. See `lib/memory.ts` to change the limits.
- **Forgetting** — Deleting a chat removes it from storage and from the assistant's memory.

> **Before deploying publicly:** `/api/chat` has no login, so anyone with the URL can use your API quota up to the rate limit. The limits (in `lib/rateLimit.ts`) are counted in memory by each server instance, so on serverless hosts such as Vercel they are approximate. Set a spending cap with your API providers, and use a shared store such as Redis if you need exact limits.

---

## Commands

```bash
npm run dev      # Development server
npm run build    # Production build
npm run start    # Production server
npm run lint     # ESLint
```

---

## License

[MIT](LICENSE)
