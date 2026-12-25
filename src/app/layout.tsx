import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/shell/Providers";

export const metadata: Metadata = {
  title: { default: "Kooka: client-ready English", template: "%s · Kooka" },
  description: "Daily games, speaking practice and coaching for clear business English: introductions, projects, money talk and closing.",
  applicationName: "Kooka",
  appleWebApp: { capable: true, title: "Kooka", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icons/icon-32.png", sizes: "32x32" }, { url: "/icons/icon-192.png", sizes: "192x192" }], apple: "/icons/apple-touch-icon.png" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#eff8f7" }, { media: "(prefers-color-scheme: dark)", color: "#0a1e24" }] };

/** Runs before first paint so the page never flashes in the wrong theme. */
const THEME = `try{var t=localStorage.getItem("kooka-theme");document.documentElement.dataset.theme=t==="dark"||t==="light"?t:matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-AU" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
