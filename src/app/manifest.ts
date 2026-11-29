import type { MetadataRoute } from "next";

/** Installable: "Add to Home Screen" opens the demo full screen, like a real phone app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ruko — a stop button inside every call",
    short_name: "Ruko",
    description: "Put a scam call on hold, tell Ruko what was said, get a calm verdict.",
    start_url: "/demo",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0f0d1a",
    theme_color: "#0f0d1a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
