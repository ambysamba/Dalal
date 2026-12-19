import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "Dalal — prendre soin de soi",
  description: "Ton espace de bien-être : discussion, quiz, sons apaisants et suivi santé.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Dalal", statusBarStyle: "default" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef4f1" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1412" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <div className="bg-orbs" aria-hidden="true"><span /><span /><span /></div>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
