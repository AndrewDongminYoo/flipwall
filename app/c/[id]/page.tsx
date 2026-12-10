"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { FlipCard } from "@/app/flip-card";
import { type Card, photoUrl, supabase } from "@/lib/supabase";

export default function CardPage() {
  const { id } = useParams<{ id: string }>();
  const [card, setCard] = useState<Card | null>(null);
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase
      .from("cards")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => (data ? setCard(data) : setMissing(true)));

    // Claps from anyone, anywhere, show up live.
    const channel = supabase
      .channel(`card-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "cards", filter: `id=eq.${id}` },
        (payload) => setCard(payload.new as Card),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  async function clap() {
    if (!card) return;
    setCard({ ...card, claps: card.claps + 1 });
    await supabase.rpc("clap", { card: card.id });
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: card?.name, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    }
  }

  if (missing) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="text-zinc-400">This card does not exist.</p>
        <Link href="/" className="text-accent underline">
          Make your own
        </Link>
      </main>
    );
  }

  if (!card) {
    return <main className="flex flex-1 items-center justify-center text-zinc-500">Loading…</main>;
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-5 py-10">
      <FlipCard front={photoUrl(card.front_path)} back={photoUrl(card.back_path)} alt={card.name} />
      <p className="text-sm text-zinc-500">Tap the card to flip it</p>
      <div className="text-center">
        <h1 className="text-3xl font-bold">{card.name}</h1>
        {card.tagline && <p className="mt-1 text-zinc-400">{card.tagline}</p>}
      </div>
      <div className="flex gap-3">
        <button
          onClick={clap}
          className="rounded-full bg-zinc-800 px-5 py-3 text-lg active:scale-95"
        >
          👏 {card.claps}
        </button>
        <button onClick={share} className="rounded-full bg-accent px-5 py-3 font-semibold text-black">
          {copied ? "Link copied" : "Share"}
        </button>
      </div>
      <div className="flex gap-4 text-sm text-zinc-400">
        <Link href="/wall" className="underline">
          See the wall
        </Link>
        <Link href="/" className="underline">
          Make your own
        </Link>
      </div>
    </main>
  );
}
