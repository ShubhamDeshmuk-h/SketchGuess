import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SketchGuess – Real-time Drawing & Guessing Game",
  description: "Draw, guess, and compete with friends in this real-time multiplayer drawing game!",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%237c6ff7' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z'/><path d='m15 5 4 4'/></svg>" />
      </head>
      <body>{children}</body>
    </html>
  );
}
