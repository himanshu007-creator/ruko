import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon for iOS ("Add to Home Screen"), drawn at build time. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f0d1a" }}>
        <svg viewBox="0 0 64 64" width="130" height="130">
          <path d="M32 4c8 0 14 1.6 18.5 4.2 1.6.9 2.6 2.6 2.4 4.4L51 36c-1 9-9 17-19 23-10-6-18-14-19-23L11.1 12.6c-.2-1.8.8-3.5 2.4-4.4C18 5.6 24 4 32 4Z" fill="#F2545B" />
          <rect x="17" y="17" width="30" height="21" rx="10.5" fill="#FFF4EC" />
          <ellipse cx="25.5" cy="26.5" rx="3" ry="3.8" fill="#1C1830" />
          <ellipse cx="38.5" cy="26.5" rx="3" ry="3.8" fill="#1C1830" />
          <path d="M29.5 32c1.4 1.4 3.6 1.4 5 0" stroke="#1C1830" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    ),
    size,
  );
}
