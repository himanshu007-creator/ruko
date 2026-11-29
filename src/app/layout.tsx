import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ruko — a stop button inside every phone call",
  description:
    "Ruko puts a scam call on hold, listens to the elder in their own language, and gives a calm verdict with fixed rules. Prototype for the Wispr hackathon.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
