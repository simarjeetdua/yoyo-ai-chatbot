export type Message = {
  role: "user" | "assistant";
  content: string;
  isStreaming?: boolean;
  /** A failure notice shown to the user. Never sent to the model. */
  isError?: boolean;
};

export type Conversation = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
};
