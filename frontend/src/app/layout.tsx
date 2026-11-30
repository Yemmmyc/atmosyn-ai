import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ATMOSYN | Environmental Intelligence. Everywhere.",
  description:
    "ATMOSYN is a geospatial Environmental Intelligence Platform powered by an autonomous 6-step AI agent and Firebase AI Logic Hybrid Inference (on-device Gemini Nano + Cloud Gemini).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-theme-main text-theme-text font-sans antialiased selection:bg-[#8057E8] selection:text-[#F3F1FA]">
        {children}
      </body>
    </html>
  );
}
