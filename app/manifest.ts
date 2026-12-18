import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dalal — prendre soin de soi",
    short_name: "Dalal",
    description: "Discussion, quiz, sons apaisants et suivi santé.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f2ec",
    theme_color: "#2f6f62",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
