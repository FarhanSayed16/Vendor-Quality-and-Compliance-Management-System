import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
import { DatabaseProvider } from "@/context/DatabaseProvider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const SVG_FAVICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#0b0b0c"/><rect x="2.5" y="2.5" width="27" height="27" rx="6.5" fill="none" stroke="#8a8d93" stroke-opacity="0.5" stroke-width="1.5"/><circle cx="25" cy="7" r="3.2" fill="#c8102e"/><text x="15.5" y="21" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#f5f6f8" text-anchor="middle">Q12</text></svg>',
  );

export const metadata: Metadata = {
  title: "VQCMS | Group 12 — Quality & Compliance Intelligence",
  description:
    "Precision Auto Parts relational vendor quality, quarantine containment, SLA governance, and warranty recovery platform powered by live SQLite WebAssembly.",
  icons: {
    icon: SVG_FAVICON,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="relative min-h-full text-ink antialiased">
        <div className="obsidian-atmosphere" aria-hidden="true" />
        <DatabaseProvider>
          <AppShell>{children}</AppShell>
        </DatabaseProvider>
      </body>
    </html>
  );
}
