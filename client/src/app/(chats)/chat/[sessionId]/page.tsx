"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { ChatView } from "@/modules/chats/ui/components/views";

const ChatPage = () => {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [isStreaming, setIsStreaming] = useState(false);

  const handleStreamingChange = (streaming: boolean) => {
    setIsStreaming(streaming);
  };

  return (
    <div className="flex flex-col h-full w-full bg-background">
      <ChatView
        sessionId={sessionId}
        onStreamingChange={handleStreamingChange}
      />
    </div>
  );
};

export default ChatPage;
