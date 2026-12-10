import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { CardView } from "./card-view";

// The shared link previews as the card owner's name and line.
export async function generateMetadata({ params }: PageProps<"/c/[id]">): Promise<Metadata> {
  "use cache";
  // Short life: a failed query or a deleted card does not stick.
  cacheLife("minutes");
  const { id } = await params;
  const card = await supabase
    .from("cards")
    .select("name, tagline")
    .eq("id", id)
    .maybeSingle()
    .then(({ data }) => data, () => null);
  // Cards can show phone numbers and emails: keep them out of search.
  const robots = { index: false, follow: false };
  if (!card) return { title: "Card not found", robots };
  const description = card.tagline ?? "Tap to flip this paper card, then put yours on the live wall.";
  return {
    title: card.name,
    description,
    robots,
    openGraph: { title: `${card.name} · Flip Wall`, description, type: "profile" },
    twitter: { card: "summary_large_image", title: `${card.name} · Flip Wall`, description },
  };
}

export default function CardPage() {
  return (
    <Suspense
      fallback={<main className="flex flex-1 items-center justify-center text-zinc-500">Loading…</main>}
    >
      <CardView />
    </Suspense>
  );
}
