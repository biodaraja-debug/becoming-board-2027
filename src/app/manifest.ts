import type { MetadataRoute } from "next";

/** Lets phones add the board to the home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The 2027 Becoming Board", short_name: "Becoming", id: "/", start_url: "/", display: "standalone",
    background_color: "#FDFAF6", theme_color: "#FDFAF6",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
