import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/store/AuthContext";

export const metadata: Metadata = {
  title: "AdadiNEXT - Personalized Learning Platform",
  description:
    "Next-generation learning platform that connects learners, parents, educators, and institutions with high-quality educational content, tools, and resources.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="antialiased min-h-screen bg-light-canvas text-light-on-canvas">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
