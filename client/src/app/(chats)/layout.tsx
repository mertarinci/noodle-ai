import { SidebarProvider } from "@/components/ui/sidebar";
import { ChatsSidebar } from "@/modules/chats/ui/components/chats-sidebar";
import { ChatsNavbar } from "@/modules/chats/ui/components/chats-navbar";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

interface Props {
  children: React.ReactNode;
}

const Layout = async ({ children }: Props) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/sign-in");
  }

  return (
    <SidebarProvider>
      <ChatsSidebar />
      <main className="flex flex-col h-screen w-screen bg-muted">
        <ChatsNavbar />
        <div className="flex-1 overflow-y-auto px-4 bg-background">
          {children}
        </div>
      </main>
    </SidebarProvider>
  );
};

export default Layout;
