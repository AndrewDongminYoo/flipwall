"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState, useSyncExternalStore } from "react";
import { FlipCard } from "@/app/flip-card";
import { type Card, photoUrl, supabase } from "@/lib/supabase";

export default function Wall() {
  const [cards, setCards] = useState<Card[]>([]);
  const [qr, setQr] = useState<string | null>(null);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.host,
    () => "",
  );

  useEffect(() => {
    QRCode.toDataURL(window.location.origin, { margin: 1, width: 320 }).then(setQr);
  }, []);

  useEffect(() => {
    supabase
      .from("cards")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(60)
      .then(({ data }) => data && setCards(data));

    const channel = supabase
      .channel("wall")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) => [payload.new as Card, ...prev.filter((c) => c.id !== payload.new.id)]),
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) => prev.map((c) => (c.id === payload.new.id ? (payload.new as Card) : c))),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) => prev.filter((c) => c.id !== payload.old.id)),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <main className="flex flex-1 flex-col gap-8 p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl font-bold tracking-tight">
            Flip <span className="text-accent">Wall</span>
          </h1>
          <p className="mt-2 text-xl text-zinc-400">
            {cards.length} paper {cards.length === 1 ? "card" : "cards"}, live.
          </p>
        </div>
        <div className="flex items-center gap-4">
          {qr && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code for ${origin}`} className="h-32 w-32 rounded-lg bg-white" />
          )}
          <Link href="/" className="rounded-xl bg-accent px-6 py-4 text-2xl font-semibold text-black">
            Add yours → {origin}
          </Link>
        </div>
      </header>

      {cards.length === 0 ? (
        <p className="m-auto text-2xl text-zinc-500">
          No cards yet. Snap yours at <span className="text-accent">{origin}</span>
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((card, i) => (
            <li key={card.id} className="animate-[pop-in_600ms_ease-out]">
              <Link href={`/c/${card.id}`} className="block">
                <FlipCard
                  front={photoUrl(card.front_path)}
                  back={photoUrl(card.back_path)}
                  alt={card.name}
                  autoFlip
                  delay={(i % 6) * 0.8}
                />
              </Link>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-lg font-semibold">{card.name}</p>
                  {card.tagline && <p className="truncate text-sm text-zinc-400">{card.tagline}</p>}
                </div>
                <span className="shrink-0 text-zinc-400">👏 {card.claps}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
