"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ChatAPI,
  type SessionResponse,
  type ChatHistoryResponse,
  type UserSessionsResponse,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";

export interface ChatSession {
  session_id: string;
  created_at: string;
  lastMessage?: string;
  messageCount?: number;
}

export function useChatSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: authData } = authClient.useSession();

  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if user is authenticated
      if (!authData?.user?.id) {
        setSessions([]);
        setLoading(false);
        return;
      }

      // Fetch all sessions for the user from the database
      const userSessionsResponse = await ChatAPI.getUserSessions(
        authData.user.id
      );
      const userSessions = userSessionsResponse.sessions;

      // If no sessions in database, return empty array
      if (userSessions.length === 0) {
        setSessions([]);
        setLoading(false);
        return;
      }

      // For each session, get the chat history to determine last message and message count
      const sessionPromises = userSessions.map(
        async (session): Promise<ChatSession | null> => {
          try {
            const history = await ChatAPI.getChatHistory(
              session.session_id,
              authData.user.id
            );

            const firstUserMessage = history.messages
              .filter((msg) => msg.role === "user")
              .shift()?.content;

            return {
              session_id: session.session_id,
              created_at: session.created_at,
              lastMessage: firstUserMessage || "New chat",
              messageCount: history.messages.length,
            };
          } catch (error: any) {
            console.error(
              `Failed to load session ${session.session_id}:`,
              error
            );
            return null;
          }
        }
      );

      const sessionResults = await Promise.all(sessionPromises);
      const loadedSessions = sessionResults
        .filter((session): session is ChatSession => session !== null)
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );

      setSessions(loadedSessions);

      // Update localStorage to keep it in sync with database
      const sessionIds = loadedSessions.map((session) => session.session_id);
      localStorage.setItem("chat_sessions", JSON.stringify(sessionIds));
    } catch (error) {
      console.error("Failed to load chat sessions:", error);
      setError("Failed to load chat sessions");
    } finally {
      setLoading(false);
    }
  }, [authData]);

  const refreshSessions = useCallback(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (authData?.user?.id) {
      loadSessions();
    } else if (authData !== undefined) {
      setSessions([]);
      setLoading(false);
    }
  }, [authData, loadSessions]);

  const createSession = useCallback(
    async (sessionId?: string): Promise<string> => {
      try {
        if (!authData?.user?.id) {
          throw new Error("User not authenticated");
        }

        const response = await ChatAPI.createSession({
          session_id: sessionId,
          user_id: authData.user.id,
        });

        const newSession: ChatSession = {
          session_id: response.session_id,
          created_at: response.created_at,
          lastMessage: "New chat",
          messageCount: 0,
        };

        // Add to sessions state
        setSessions((prev) => [newSession, ...prev]);

        // Update localStorage to keep it in sync
        const storedSessions = localStorage.getItem("chat_sessions");
        const sessionIds: string[] = storedSessions
          ? JSON.parse(storedSessions)
          : [];

        if (!sessionIds.includes(response.session_id)) {
          sessionIds.push(response.session_id);
          localStorage.setItem("chat_sessions", JSON.stringify(sessionIds));
        }

        return response.session_id;
      } catch (error) {
        throw error;
      }
    },
    [authData]
  );

  const deleteSession = useCallback(
    async (sessionId: string) => {
      try {
        if (!authData?.user?.id) {
          throw new Error("User not authenticated");
        }

        await ChatAPI.clearChatHistory(sessionId, authData.user.id);
        const storedSessions = localStorage.getItem("chat_sessions");
        if (storedSessions) {
          const sessionIds: string[] = JSON.parse(storedSessions);
          const updatedSessions = sessionIds.filter((id) => id !== sessionId);
          localStorage.setItem(
            "chat_sessions",
            JSON.stringify(updatedSessions)
          );
        }

        setSessions((prev) =>
          prev.filter((session) => session.session_id !== sessionId)
        );
      } catch (error) {
        throw error;
      }
    },
    [authData]
  );

  const updateSessionLastMessage = useCallback(
    (sessionId: string, message: string) => {
      setSessions((prev) =>
        prev.map((session) =>
          session.session_id === sessionId
            ? {
                ...session,
                lastMessage:
                  session.lastMessage === "New chat"
                    ? message
                    : session.lastMessage,
              }
            : session
        )
      );
    },
    []
  );

  return {
    sessions,
    loading,
    error,
    createSession,
    deleteSession,
    updateSessionLastMessage,
    refreshSessions,
    reload: loadSessions,
  };
}
