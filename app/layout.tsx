import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/host-grotesk";
import "./globals.css";

export const metadata: Metadata = { title: "Psquare control room", robots: { index: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "dark light" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
