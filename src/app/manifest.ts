import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Kooka: client-ready English", short_name: "Kooka", description: "Daily games and speaking practice for clear business English.",
    start_url: "/", scope: "/", display: "standalone", background_color: "#eff8f7", theme_color: "#eff8f7", lang: "en-AU", categories: ["education", "business"],
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
    shortcuts: [{ name: "Daily mix", url: "/play/daily" }, { name: "Talk for a minute", url: "/play/tick-talk" }, { name: "Review", url: "/play/review" }],
  };
}
