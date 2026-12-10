import type { Metadata } from "next";

// Cards can show phone numbers and emails: keep the wall out of search.
export const metadata: Metadata = {
  title: "Live wall",
  robots: { index: false, follow: false },
};

export default function WallLayout({ children }: { children: React.ReactNode }) {
  return children;
}
