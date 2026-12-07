import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Weather Intelligence Platform",
  description:
    "Live atmospheric intelligence, current conditions, and 5-day forecast powered by Open-Meteo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
