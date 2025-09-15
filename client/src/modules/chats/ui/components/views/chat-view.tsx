"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  SendIcon,
  BotIcon,
  UserIcon,
  Loader2Icon,
  MessageSquareIcon,
  ArrowLeftIcon,
} from "lucide-react";
import {
  ChatAPI,
  type Message,
  type ChatHistoryResponse,
  parseStreamResponse,
} from "@/lib/api";
import { useChatSessions } from "@/hooks/use-chat-sessions";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { authClient } from "@/lib/auth-client";
import ReactMarkdown from "react-markdown";

interface ChatMessage extends Message {
  id: string;
  timestamp: string;
  isStreaming?: boolean;
}

interface ChatViewProps {
  sessionId: string;
  onStreamingChange?: (isStreaming: boolean) => void;
  onStopStreaming?: () => void;
}

export const ChatView = ({
  sessionId,
  onStreamingChange,
  onStopStreaming,
}: ChatViewProps) => {
  const router = useRouter();
  const { updateSessionLastMessage, refreshSessions } = useChatSessions();
  const { data: authData } = authClient.useSession();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sessionExists, setSessionExists] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (sessionId) {
      loadChatHistory();
    }
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!loadingHistory && messages.length > 0) {
      // Scroll to bottom when chat history is loaded
      setTimeout(() => {
        scrollToBottom(true); // Instant scroll for initial load
      }, 100);
    }
  }, [loadingHistory, messages.length]);

  const scrollToBottom = (instant = false) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({
        behavior: instant ? "instant" : "smooth",
        block: "end",
      });
    }
  };

  const loadChatHistory = async () => {
    try {
      if (!authData?.user?.id) {
        console.error("User not authenticated");
        setSessionExists(false);
        setLoadingHistory(false);
        return;
      }

      setLoadingHistory(true);

      const history = await ChatAPI.getChatHistory(sessionId, authData.user.id);

      const chatMessages: ChatMessage[] = history.messages.map(
        (msg, index) => ({
          id: `${sessionId}-${index}`,
          role: msg.role as "user" | "assistant" | "system",
          content: msg.content,
          timestamp: msg.timestamp,
        })
      );

      setMessages(chatMessages);
      setSessionExists(true);

      setTimeout(() => {
        scrollToBottom(true);
      }, 100);
    } catch (error: any) {
      console.error("Failed to load chat history:", error);
      setSessionExists(false);
    } finally {
      setLoadingHistory(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading || isStreaming) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const assistantMessageId = `assistant-${Date.now()}`;
    const assistantMessage: ChatMessage = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date().toISOString(),
      isStreaming: true,
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setInput("");
    setIsStreaming(true);
    onStreamingChange?.(true);

    try {
      const conversationMessages: Message[] = [
        {
          role: userMessage.role,
          content: userMessage.content,
          timestamp: userMessage.timestamp,
        },
      ];

      abortControllerRef.current = new AbortController();
      const stream = await ChatAPI.sendMessageStream({
        messages: conversationMessages,
        session_id: sessionId,
      });

      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      try {
        while (true) {
          const { value, done } = await reader.read();

          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const parsed = parseStreamResponse(line);
              if (parsed?.content) {
                assistantContent += parsed.content;

                setMessages((prev) =>
                  prev.map((msg) =>
                    msg.id === assistantMessageId
                      ? {
                          ...msg,
                          content: assistantContent,
                          isStreaming: !parsed.finished,
                        }
                      : msg
                  )
                );

                if (parsed.finished) {
                  updateSessionLastMessage(sessionId, userMessage.content);
                  refreshSessions();
                  break;
                }
              }

              if (parsed?.error) {
                throw new Error(parsed.error);
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }
    } catch (error) {
      console.error("Failed to send message:", error);

      setMessages((prev) =>
        prev.filter((msg) => msg.id !== assistantMessageId)
      );

      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: "assistant",
        content:
          "Sorry, I encountered an error processing your message. Please try again.",
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsStreaming(false);
      onStreamingChange?.(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const stopStreaming = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsStreaming(false);
      onStreamingChange?.(false);

      setMessages((prev) =>
        prev.map((msg) =>
          msg.isStreaming ? { ...msg, isStreaming: false } : msg
        )
      );
    }
  };

  const handleStopStreaming = onStopStreaming || stopStreaming;

  if (loadingHistory) {
    return (
      <div className="flex flex-col h-full w-full bg-background">
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Loader2Icon className="h-6 w-6 animate-spin" />
            Loading chat history...
          </div>
        </div>
      </div>
    );
  }

  if (!sessionExists) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-4">
          <MessageSquareIcon className="h-16 w-16 text-muted-foreground mx-auto" />
          <div>
            <h2 className="text-xl font-semibold mb-2">
              Chat session not found
            </h2>
            <p className="text-muted-foreground mb-4">
              This chat session doesn't exist or has been deleted.
            </p>
            <Button onClick={() => router.push("/dashboard")}>
              Return to Dashboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 container py-4 h-full">
      <Card className="h-full flex flex-col">
        <div className="flex-1 min-h-0">
          <ScrollArea className="h-full p-4">
            <div className="space-y-4">
              {messages.length === 0 ? (
                <div className="text-center py-12">
                  <BotIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    Start a conversation
                  </h3>
                  <p className="text-muted-foreground">
                    Send a message to begin chatting with the AI assistant.
                  </p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "flex gap-3 max-w-4xl",
                      message.role === "user" ? "ml-auto" : "mr-auto"
                    )}
                  >
                    {message.role === "assistant" && (
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center">
                          <BotIcon className="h-4 w-4" />
                        </div>
                      </div>
                    )}

                    <div
                      className={cn(
                        "flex-1 space-y-2",
                        message.role === "user" && "flex flex-col items-end"
                      )}
                    >
                      <div
                        className={cn(
                          "rounded-lg px-4 py-3 max-w-prose",
                          message.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted"
                        )}
                      >
                        <div className="whitespace-pre-wrap break-words">
                          <ReactMarkdown
                            components={{
                              p: ({ children }) => <span>{children}</span>,
                              strong: ({ children }) => (
                                <strong className="font-bold">
                                  {children}
                                </strong>
                              ),
                              em: ({ children }) => (
                                <em className="italic">{children}</em>
                              ),
                              code: ({ children }) => (
                                <code className="bg-muted px-1 py-0.5 rounded text-sm font-mono">
                                  {children}
                                </code>
                              ),
                              pre: ({ children }) => (
                                <pre className="bg-muted p-2 rounded overflow-x-auto">
                                  {children}
                                </pre>
                              ),
                            }}
                          >
                            {message.content}
                          </ReactMarkdown>
                          {message.isStreaming && (
                            <span className="inline-block w-2 h-5 bg-current ml-1 animate-pulse" />
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {message.role === "user" && (
                          <UserIcon className="h-3 w-3" />
                        )}
                        <span>
                          {formatDistanceToNow(
                            new Date(
                              message.timestamp.includes("Z") ||
                              message.timestamp.includes("+")
                                ? message.timestamp
                                : message.timestamp + "Z"
                            ),
                            {
                              addSuffix: true,
                            }
                          )}
                        </span>
                        {message.isStreaming && (
                          <Badge variant="secondary" className="text-xs">
                            Generating...
                          </Badge>
                        )}
                      </div>
                    </div>

                    {message.role === "user" && (
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                          <UserIcon className="h-4 w-4" />
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <div ref={messagesEndRef} />
          </ScrollArea>
        </div>

        <div className="border-t p-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              disabled={isLoading || isStreaming}
              className="flex-1"
            />
            <Button
              onClick={sendMessage}
              disabled={!input.trim() || isLoading || isStreaming}
              size="icon"
            >
              {isLoading || isStreaming ? (
                <Loader2Icon className="h-4 w-4 animate-spin" />
              ) : (
                <SendIcon className="h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
            <span>Press Enter to send</span>
            {isStreaming && (
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                AI is responding...
              </span>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
