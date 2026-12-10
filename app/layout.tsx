import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Flip Wall — your paper card, live on the big screen",
    template: "%s · Flip Wall",
  },
  description:
    "Snap the front and back of a paper card. Get a flippable link to share, and watch it land on the live wall.",
  applicationName: "Flip Wall",
  appleWebApp: { title: "Flip Wall" },
  openGraph: { siteName: "Flip Wall" },
};

// Dark browser chrome on phones, matching the page.
export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0b0b0f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
