import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "InOut",
    short_name: "InOut",
    description: "Minimalist AI Finance Tracker",
    start_url: "/",
    display: "standalone",
    background_color: "#1D1E20",
    theme_color: "#1D1E20",
    icons: [
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
