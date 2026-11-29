import type { NextConfig } from "next";

const securityHeaders = [
  // The simulator needs the microphone, but only for this origin.
  { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
];

const nextConfig: NextConfig = {
  // One small self-contained server for the Docker image.
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    // Animations, icons and the Lottie WASM never change for a given build: cache for a year.
    // (Rebuilds that change them should change the file name.)
    const immutable = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/lottie/:file*", headers: immutable },
      { source: "/generative-icons/:file*", headers: immutable },
    ];
  },
};

export default nextConfig;
