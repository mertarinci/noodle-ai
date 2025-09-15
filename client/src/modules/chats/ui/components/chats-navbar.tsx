"use client";

import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { ArrowLeftIcon, PlusIcon, PanelLeftIcon } from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useChatSessions } from "@/hooks/use-chat-sessions";
import { useState } from "react";

interface NavbarProps {
  title?: string;
  subtitle?: string;
  showBackButton?: boolean;
  backButtonLabel?: string;
  backButtonHref?: string;
  showNewChatButton?: boolean;
  isStreaming?: boolean;
  onStopStreaming?: () => void;
}

export const ChatsNavbar = ({
  title,
  subtitle,
  showBackButton = false,
  backButtonLabel = "Back",
  backButtonHref = "/dashboard",
  showNewChatButton = false,
  isStreaming = false,
  onStopStreaming,
}: NavbarProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const { toggleSidebar } = useSidebar();
  const { createSession } = useChatSessions();
  const [isCreating, setIsCreating] = useState(false);

  const isDashboard =
    pathname === "/dashboard" || pathname?.includes("/dashboard");
  const isChatPage = pathname?.includes("/chat/") && !isDashboard;

  const finalTitle =
    title ||
    (isDashboard ? "Dashboard" : isChatPage ? "Chat Session" : "Noodle AI");
  const finalSubtitle =
    subtitle ||
    (isDashboard
      ? "Welcome back! Here's your chat activity overview."
      : undefined);
  const finalShowNewChatButton =
    showNewChatButton !== undefined ? showNewChatButton : isDashboard;
  const finalShowBackButton =
    showBackButton !== undefined ? showBackButton : isChatPage;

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

  const handleBackClick = () => {
    router.push(backButtonHref);
  };

  return (
    <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-4">
          {/* Sidebar Toggle Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className="h-9 w-9 p-0 ml-2"
          >
            <PanelLeftIcon className="h-4 w-4" />
            <span className="sr-only">Toggle sidebar</span>
          </Button>

          {finalShowBackButton && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBackClick}
              className="gap-2"
            >
              <ArrowLeftIcon className="h-4 w-4" />
              {backButtonLabel}
            </Button>
          )}

          <div>
            <h1
              className={
                isDashboard ? "text-2xl font-bold" : "text-lg font-semibold"
              }
            >
              {finalTitle}
            </h1>
            {finalSubtitle && (
              <p className="text-muted-foreground text-sm">{finalSubtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isStreaming && onStopStreaming && (
            <Button onClick={onStopStreaming} variant="outline" size="sm">
              Stop Generation
            </Button>
          )}

          {finalShowNewChatButton && (
            <Button
              onClick={handleNewChat}
              disabled={isCreating}
              className="gap-2"
            >
              <PlusIcon className="h-4 w-4" />
              {isCreating ? "Creating..." : "New Chat"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
