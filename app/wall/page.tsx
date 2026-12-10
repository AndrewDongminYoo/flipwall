"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState, useSyncExternalStore } from "react";
import { FlipCard } from "@/app/flip-card";
import {
  type Card,
  clapsVersion,
  photoUrl,
  rememberCard,
  subscribeClaps,
  supabase,
  withSeenClaps,
} from "@/lib/supabase";

const NEW_FOR_MS = 10_000;

export default function Wall() {
  const [cards, setCards] = useState<Card[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [live, setLive] = useState(false);
  const [fresh, setFresh] = useState<string[]>([]);
  const [qr, setQr] = useState<string | null>(null);
  // A clap made on a card page shows here at once when Back returns.
  useSyncExternalStore(subscribeClaps, clapsVersion, () => 0);
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.host,
    () => "",
  );

  useEffect(() => {
    QRCode.toDataURL(`${window.location.origin}/new`, { margin: 1, width: 320 }).then(setQr);
  }, []);

  useEffect(() => {
    let alive = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const load = () =>
      supabase
        .from("cards")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60)
        .then(({ data }) => {
          if (!alive || !data) return;
          setCards(data);
          setLoaded(true);
        });
    load();

    const channel = supabase
      .channel("wall")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "cards" }, (payload) => {
        const card = payload.new as Card;
        setCards((prev) => [card, ...prev.filter((c) => c.id !== card.id)]);
        // Mark the arrival for a few seconds, so the room sees where it landed.
        setFresh((prev) => [...prev.filter((id) => id !== card.id), card.id]);
        const timer = setTimeout(() => {
          timers.delete(timer);
          setFresh((prev) => prev.filter((id) => id !== card.id));
        }, NEW_FOR_MS);
        timers.add(timer);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) => prev.map((c) => (c.id === payload.new.id ? (payload.new as Card) : c))),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) => prev.filter((c) => c.id !== payload.old.id)),
      )
      .subscribe((status) => {
        if (!alive) return;
        setLive(status === "SUBSCRIBED");
        // Events sent while the socket was down are gone: read the list again.
        if (status === "SUBSCRIBED") load();
      });

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    // A page restored from the back/forward cache runs no effects: read again.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) load();
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <main className="flex flex-1 flex-col gap-8 p-5 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p
            className={`eyebrow mb-3 flex items-center gap-2 ${live ? "text-accent" : "text-zinc-500"}`}
            role="status"
          >
            <span className="live-dot" aria-hidden />
            {live ? "Live" : "Connecting"}
          </p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Flip <span className="text-accent">Wall</span>
          </h1>
          <p className="mt-2 text-lg text-zinc-400 sm:text-xl">
            {loaded ? (
              <>
                <span className="tabular-nums">{cards.length}</span> paper{" "}
                {cards.length === 1 ? "card" : "cards"}, live.
              </>
            ) : (
              "Gathering the cards…"
            )}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {qr && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qr}
              alt={`QR code for ${origin}`}
              className="hidden h-32 w-32 rounded-lg bg-white sm:block"
            />
          )}
          <Link
            href="/new"
            className="rounded-xl bg-accent px-5 py-3 text-lg font-semibold text-black sm:px-6 sm:py-4 sm:text-2xl"
          >
            Add yours<span className="hidden sm:inline"> → {origin}/new</span>
          </Link>
        </div>
      </header>

      {!loaded ? (
        <ul
          aria-hidden
          className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {[0, 1, 2, 3].map((i) => (
            <li key={i} className="shimmer aspect-[1.75/1] rounded-xl" />
          ))}
        </ul>
      ) : cards.length === 0 ? (
        <p className="m-auto text-center text-2xl text-zinc-500">
          No cards yet. Snap yours at <span className="text-accent">{origin}/new</span>
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cards.map((listed) => {
            const card = withSeenClaps(listed);
            const isNew = fresh.includes(card.id);
            return (
              <li key={card.id} className="pop-in">
                <Link
                  href={`/c/${card.id}`}
                  aria-label={`${card.name}'s card`}
                  onClick={() => rememberCard(card)}
                  className={`relative block rounded-xl ${isNew ? "glow-new" : ""}`}
                >
                  <FlipCard
                    front={photoUrl(card.front_path)}
                    back={photoUrl(card.back_path)}
                    alt={card.name}
                    autoFlip
                    seed={card.id}
                  />
                  {isNew && (
                    <span className="eyebrow absolute -left-2 -top-2 rounded-full bg-accent px-2.5 py-1 font-medium text-black">
                      New
                    </span>
                  )}
                </Link>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold">{card.name}</p>
                    {card.tagline && <p className="truncate text-sm text-zinc-400">{card.tagline}</p>}
                  </div>
                  <span className="shrink-0 tabular-nums text-zinc-400">👏 {card.claps}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
