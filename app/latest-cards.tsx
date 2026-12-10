"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FlipCard } from "@/app/flip-card";
import { type Card, photoUrl, rememberCard, supabase } from "@/lib/supabase";

export function LatestCards() {
  const [cards, setCards] = useState<Card[]>([]);

  useEffect(() => {
    supabase
      .from("cards")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6)
      .then(({ data }) => data && setCards(data));

    const channel = supabase
      .channel("latest")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) =>
          [payload.new as Card, ...prev.filter((c) => c.id !== payload.new.id)].slice(0, 6),
        ),
      )
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "cards" }, (payload) =>
        setCards((prev) => prev.filter((c) => c.id !== payload.old.id)),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  if (cards.length === 0) return null;

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-500">
        Just landed on the wall
      </h2>
      <ul className="grid grid-cols-3 gap-3">
        {cards.map((card) => (
          <li key={card.id} className="pop-in">
            <Link
              href={`/c/${card.id}`}
              aria-label={`${card.name}'s card`}
              onClick={() => rememberCard(card)}
              className="block rounded-xl"
            >
              <FlipCard
                front={photoUrl(card.front_path)}
                back={photoUrl(card.back_path)}
                alt={card.name}
                autoFlip
                seed={card.id}
              />
            </Link>
            <p className="mt-1 truncate text-xs text-zinc-400">{card.name}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
