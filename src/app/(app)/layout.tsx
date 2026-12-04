import type { Metadata, Viewport } from "next";
import "./app.css";
import "./app-extra.css";

export const metadata: Metadata = {
  title: "Radius — your neighborhood, your people",
  description: "Join small, recurring activity groups in your neighborhood. Be a regular from day one.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f7f4ed" };

// Root layout for the app (separate from the experiment site and the old /demo prototype).
export default function AppRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
