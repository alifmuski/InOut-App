import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "InOut - AI Finance Tracker",
    short_name: "InOut",
    description: "Smart chat-based income & expense tracker",
    start_url: "/",
    display: "standalone",
    background_color: "#0f172a",
    theme_color: "#F6F7F9",
    icons: [
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
