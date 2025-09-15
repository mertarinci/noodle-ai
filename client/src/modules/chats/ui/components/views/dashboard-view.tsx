"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquareIcon,
  PlusIcon,
  ActivityIcon,
  BotIcon,
  TrendingUpIcon,
  ClockIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useChatSessions } from "@/hooks/use-chat-sessions";
import { ChatAPI, type HealthResponse } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";

interface DashboardStats {
  totalChats: number;
  totalMessages: number;
  averageMessagesPerChat: number;
  lastChatTime?: string;
}

export const DashboardView = () => {
  const router = useRouter();
  const {
    sessions,
    loading: sessionsLoading,
    createSession,
    refreshSessions,
  } = useChatSessions();
  const [isCreating, setIsCreating] = useState(false);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalChats: 0,
    totalMessages: 0,
    averageMessagesPerChat: 0,
  });

  useEffect(() => {
    checkHealth();
    refreshSessions();
  }, [refreshSessions]);

  useEffect(() => {
    if (!sessionsLoading && sessions) {
      calculateStats();
    }
  }, [sessions, sessionsLoading]);

  const checkHealth = async () => {
    try {
      const healthData = await ChatAPI.checkHealth();
      setHealth(healthData);
    } catch (error) {
      console.error("Failed to check health:", error);
      setHealth({ status: "unhealthy", service: "chat-api" });
    } finally {
      setHealthLoading(false);
    }
  };

  const calculateStats = () => {
    const totalChats = sessions.length;
    const totalMessages = sessions.reduce(
      (sum, session) => sum + (session.messageCount || 0),
      0
    );
    const averageMessagesPerChat =
      totalChats > 0 ? Math.round(totalMessages / totalChats) : 0;

    const lastChatTime =
      sessions.length > 0
        ? sessions.sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )[0].created_at
        : undefined;

    setStats({
      totalChats,
      totalMessages,
      averageMessagesPerChat,
      lastChatTime,
    });
  };

  const handleNewChat = async () => {
    try {
      setIsCreating(true);
      const sessionId = await createSession();
      router.push(`/chat/${sessionId}`);
    } catch (error) {
      console.error("Failed to create new chat:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const recentChats = sessions.slice(0, 3);

  return (
    <div className="min-h-full container py-8 px-6 space-y-8">
      {/* Status Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 px-6 pt-6">
            <CardTitle className="text-sm font-medium">AI Status</CardTitle>
            <ActivityIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="flex items-center gap-2">
              {healthLoading ? (
                <Badge variant="secondary">Checking...</Badge>
              ) : (
                <Badge
                  variant={
                    health?.status === "healthy" ? "default" : "destructive"
                  }
                  className={health?.status === "healthy" ? "bg-green-500" : ""}
                >
                  {health?.status === "healthy" ? "Online" : "Offline"}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {health?.service || "chat-api"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 px-6 pt-6">
            <CardTitle className="text-sm font-medium">Total Chats</CardTitle>
            <MessageSquareIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="text-2xl font-bold">
              {sessionsLoading ? "-" : stats.totalChats}
            </div>
            <p className="text-xs text-muted-foreground">
              Conversation sessions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 px-6 pt-6">
            <CardTitle className="text-sm font-medium">
              Total Messages
            </CardTitle>
            <BotIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="text-2xl font-bold">
              {sessionsLoading ? "-" : stats.totalMessages}
            </div>
            <p className="text-xs text-muted-foreground">Messages exchanged</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 px-6 pt-6">
            <CardTitle className="text-sm font-medium">Avg. Messages</CardTitle>
            <TrendingUpIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="text-2xl font-bold">
              {sessionsLoading ? "-" : stats.averageMessagesPerChat}
            </div>
            <p className="text-xs text-muted-foreground">Per conversation</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-8 lg:grid-cols-2">
        <Card>
          <CardHeader className="px-6 pt-6 pb-4">
            <CardTitle className="flex items-center gap-2">
              <MessageSquareIcon className="h-5 w-5" />
              Recent Chats
            </CardTitle>
            <CardDescription>Your most recent conversations</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            {sessionsLoading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading chats...
              </div>
            ) : recentChats.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquareIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No chats yet</p>
                <Button onClick={handleNewChat} disabled={isCreating}>
                  Start your first conversation
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentChats.map((session) => (
                  <div
                    key={session.session_id}
                    className="flex items-center justify-between p-4 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => router.push(`/chat/${session.session_id}`)}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {session.lastMessage || "New chat"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {session.messageCount || 0} messages
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDistanceToNow(
                        new Date(
                          session.created_at.includes("Z") ||
                          session.created_at.includes("+")
                            ? session.created_at
                            : session.created_at + "Z"
                        ),
                        {
                          addSuffix: true,
                        }
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="px-6 pt-6 pb-4">
            <CardTitle className="flex items-center gap-2">
              <ClockIcon className="h-5 w-5" />
              Quick Start
            </CardTitle>
            <CardDescription>Get started with noodle.ai</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6 space-y-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                  1
                </div>
                <div>
                  <p className="font-medium">Start a conversation</p>
                  <p className="text-sm text-muted-foreground">
                    Click "New Chat" to begin talking with the AI
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                  2
                </div>
                <div>
                  <p className="font-medium">Ask anything</p>
                  <p className="text-sm text-muted-foreground">
                    Get help with coding, writing, analysis, and more
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-lg border">
                <div className="bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
                  3
                </div>
                <div>
                  <p className="font-medium">Continue conversations</p>
                  <p className="text-sm text-muted-foreground">
                    Your chat history is saved and accessible from the sidebar
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleNewChat}
              disabled={isCreating}
              className="w-full"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              {isCreating ? "Creating..." : "Start Chatting"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Additional Info */}
      {stats.lastChatTime && (
        <Card>
          <CardContent className="px-6 py-6">
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <ClockIcon className="h-4 w-4" />
              Last chat was{" "}
              {formatDistanceToNow(
                new Date(
                  stats.lastChatTime.includes("Z") ||
                  stats.lastChatTime.includes("+")
                    ? stats.lastChatTime
                    : stats.lastChatTime + "Z"
                ),
                {
                  addSuffix: true,
                }
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
