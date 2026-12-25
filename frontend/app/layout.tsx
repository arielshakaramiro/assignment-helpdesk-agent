import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "Helpdesk Agent: RAG and tool routing you can inspect",
  description: "An internal IT helpdesk assistant that routes each question to FAQ retrieval or a ticket lookup tool and shows the decision path.",
};
export const viewport: Viewport = { themeColor: "#0e131a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
