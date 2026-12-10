"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FlipCard } from "@/app/flip-card";
import {
  type Card,
  clapsVersion,
  forgetOwnerToken,
  getOwnerToken,
  noteClaps,
  photoUrl,
  recallCard,
  subscribeClaps,
  supabase,
  withSeenClaps,
} from "@/lib/supabase";

const PARTICLES = ["👏", "👏", "✨", "🎉"];

// Claps only grow. An older echo of a clap must not pull the count back
// below what this browser already shows.
function keepClaps(prev: Card | null, next: Card): Card {
  return prev ? { ...next, claps: Math.max(prev.claps, next.claps) } : next;
}

export function CardView() {
  const { id } = useParams<{ id: string }>();
  // A card opened from the wall is already known, so it shows at once.
  const [card, setCard] = useState<Card | null>(() => recallCard(id));
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [particles, setParticles] = useState<{ id: number; emoji: string; style: CSSProperties }[]>([]);
  const nextParticle = useRef(0);
  const router = useRouter();
  // Re-render when this tab sees a newer count, also after Back shows the page again.
  useSyncExternalStore(subscribeClaps, clapsVersion, () => 0);
  const claps = card ? withSeenClaps(card).claps : 0;

  useEffect(() => {
    supabase
      .from("cards")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (data) {
          noteClaps(data.id, data.claps);
          setCard((prev) => keepClaps(prev, data));
        }
        // A failed read is not a missing card: keep what is on screen.
        // 22P02 is Postgres rejecting an id that is not a UUID.
        else if (!error || error.code === "22P02") setMissing(true);
      });

    // Claps from anyone, anywhere, show up live.
    const channel = supabase
      .channel(`card-${id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "cards", filter: `id=eq.${id}` },
        (payload) => {
          const next = payload.new as Card;
          noteClaps(next.id, next.claps);
          setCard((prev) => keepClaps(prev, next));
        },
      )
      // DELETE events carry only the primary key and cannot be filtered.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "cards" }, (payload) => {
        if (payload.old.id === id) {
          setCard(null);
          setMissing(true);
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  async function clap() {
    if (!card) return;
    burst();
    const next = claps + 1;
    noteClaps(card.id, next);
    setCard({ ...card, claps: next });
    await supabase.rpc("clap", { card: card.id });
  }

  // A spray of emoji above the clap button; each one removes itself when done.
  function burst() {
    const made = Array.from({ length: 9 }, (_, i) => {
      const angle = (-90 + (i - 4) * 20 + (Math.random() - 0.5) * 14) * (Math.PI / 180);
      const dist = 70 + Math.random() * 60;
      return {
        id: nextParticle.current++,
        emoji: PARTICLES[Math.floor(Math.random() * PARTICLES.length)],
        style: {
          "--dx": `${Math.cos(angle) * dist}px`,
          "--dy": `${Math.sin(angle) * dist}px`,
          "--s": `${0.8 + Math.random() * 0.7}`,
          "--rot": `${(Math.random() - 0.5) * 120}deg`,
        } as CSSProperties,
      };
    });
    setParticles((prev) => [...prev, ...made]);
  }

  async function remove() {
    if (!card) return;
    const token = getOwnerToken(card.id);
    if (!token) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setDeleting(true);
    const { data: deleted } = await supabase.rpc("delete_card", { card: card.id, token });
    if (deleted) {
      await supabase.storage.from("cards").remove([card.front_path, card.back_path]);
      forgetOwnerToken(card.id);
      router.push("/");
    } else {
      setDeleting(false);
      setConfirming(false);
    }
  }

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: card?.name, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  if (missing) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="text-zinc-400">This card does not exist.</p>
        <Link href="/new" className="text-accent underline">
          Make your own
        </Link>
      </main>
    );
  }

  if (!card) {
    return (
      <main
        aria-busy
        aria-label="Loading the card"
        className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-6 px-5 py-10"
      >
        <div className="shimmer aspect-[1.75/1] w-full rounded-xl" />
        <div className="shimmer h-8 w-40 rounded-lg" />
        <div className="shimmer h-12 w-48 rounded-full" />
      </main>
    );
  }

  // Only the browser that created the card holds its token.
  const isOwner = getOwnerToken(card.id) !== null;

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
          aria-label={`Clap. ${claps} so far.`}
          className="relative rounded-full bg-zinc-800 px-5 py-3 text-lg tabular-nums transition-transform active:scale-95"
        >
          👏{" "}
          <span key={claps} className="bump">
            {claps}
          </span>
          <span aria-hidden className="burst">
            {particles.map((p) => (
              <span
                key={p.id}
                style={p.style}
                onAnimationEnd={() => setParticles((prev) => prev.filter((q) => q.id !== p.id))}
              >
                {p.emoji}
              </span>
            ))}
          </span>
        </button>
        <button onClick={share} className="rounded-full bg-accent px-5 py-3 font-semibold text-black">
          {copied ? "Link copied" : "Share"}
        </button>
      </div>
      <div className="flex gap-4 text-sm text-zinc-400">
        <Link href="/wall" className="underline">
          See the wall
        </Link>
        <Link href="/new" className="underline">
          Make your own
        </Link>
      </div>
      {isOwner && (
        <button
          onClick={remove}
          disabled={deleting}
          className={`rounded-full px-4 py-2 text-sm ${
            confirming ? "bg-red-500 font-semibold text-white" : "text-red-400 underline"
          } disabled:opacity-50`}
        >
          {deleting ? "Deleting…" : confirming ? "Tap again to delete for good" : "Delete my card"}
        </button>
      )}
    </main>
  );
}
