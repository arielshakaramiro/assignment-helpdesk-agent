import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { DeskProvider } from "@/lib/desk";

export const metadata: Metadata = {
  title: "Helpdesk Agent: RAG and tool routing you can inspect",
  description: "An internal IT helpdesk assistant that routes each question to FAQ retrieval or a ticket lookup tool and shows the decision path.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f3f8f7" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <DeskProvider><Shell>{children}</Shell></DeskProvider>
      </body>
    </html>
  );
}
