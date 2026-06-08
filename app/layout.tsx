import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "World Cup 2026 Odds Board",
  description: "Fixture, team, group, and market views for FIFA World Cup 2026 odds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
