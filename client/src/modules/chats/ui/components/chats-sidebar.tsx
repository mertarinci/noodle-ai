"use client";

import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
  BotIcon,
  MessageSquareIcon,
  PlusIcon,
  TrashIcon,
  BarChart3Icon,
  MoreHorizontalIcon,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMounted } from "@/hooks/use-mobile";
import { useChatSessions } from "@/hooks/use-chat-sessions";
import { ChatsUserButton } from "./chats-user-button";
import { useState, useEffect } from "react";

export const ChatsSidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const mounted = useMounted();
  const { sessions, loading, createSession, deleteSession, refreshSessions } =
    useChatSessions();
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (mounted) {
      refreshSessions();
    }
  }, [pathname, mounted, refreshSessions]);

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

  const handleDeleteSession = async (
    sessionId: string,
    e: React.MouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      await deleteSession(sessionId);
      if (pathname === `/chat/${sessionId}`) {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Failed to delete session:", error);
    }
  };

  const truncateText = (text: string, maxLength: number = 30) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  return (
    <Sidebar>
      <SidebarHeader className="text-sidebar-accent-foreground">
        <Link href="/dashboard" className="flex items-center gap-2 px-2 pt-2">
          <Image src="/logo.svg" height={36} width={36} alt="noodle.ai" />
          <p className="text-2xl font-semibold">noodle.ai</p>
        </Link>
      </SidebarHeader>

      <div className="px-4 py-2">
        <Separator className="opacity-50 text-[#895DF6]" />
      </div>

      <SidebarContent>
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  className={cn(
                    "h-10 hover:bg-linear-to-r/oklch border border-transparent hover:border-[#895DF6]/10 from-sidebar-accent from-5% via-30% via-sidebar/50 to-sidebar/50",
                    mounted &&
                      pathname === "/dashboard" &&
                      "bg-linear-to-r/oklch border-[#895DF6]/10"
                  )}
                  isActive={mounted && pathname === "/dashboard"}
                >
                  <Link href="/dashboard">
                    <BarChart3Icon className="size-5" />
                    <span className="text-sm font-medium tracking-tight">
                      Dashboard
                    </span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="px-4 py-2">
          <Separator className="opacity-50 text-[#895DF6]" />
        </div>

        {/* Chat Sessions */}
        <SidebarGroup className="flex-1">
          <SidebarGroupLabel className="text-xs text-sidebar-muted-foreground px-2 py-1">
            Recent Chats
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {loading ? (
                <div className="px-2 py-4 text-center text-sm text-sidebar-muted-foreground">
                  Loading chats...
                </div>
              ) : sessions.length === 0 ? (
                <div className="px-2 py-4 text-center text-sm text-sidebar-muted-foreground">
                  No chats yet. Start a new conversation!
                </div>
              ) : (
                sessions.map((session) => (
                  <SidebarMenuItem key={session.session_id}>
                    <SidebarMenuButton
                      asChild
                      className={cn(
                        "h-10 hover:bg-linear-to-r/oklch border border-transparent hover:border-[#895DF6]/10 from-sidebar-accent from-5% via-30% via-sidebar/50 to-sidebar/50 group",
                        mounted &&
                          pathname === `/chat/${session.session_id}` &&
                          "bg-linear-to-r/oklch border-[#895DF6]/10"
                      )}
                      isActive={
                        mounted && pathname === `/chat/${session.session_id}`
                      }
                    >
                      <Link
                        href={`/chat/${session.session_id}`}
                        className="flex items-center justify-between w-full"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <MessageSquareIcon className="size-4 flex-shrink-0" />
                          <span className="text-sm font-medium tracking-tight truncate">
                            {truncateText(session.lastMessage || "New chat")}
                          </span>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                            >
                              <MoreHorizontalIcon className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-32">
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={(e) =>
                                handleDeleteSession(session.session_id, e)
                              }
                            >
                              <TrashIcon className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="text-white">
        <ChatsUserButton />
      </SidebarFooter>
    </Sidebar>
  );
};
