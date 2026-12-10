"use client";

import { useState } from "react";

type Props = {
  front: string;
  back: string;
  alt: string;
  autoFlip?: boolean;
  className?: string;
  // Any stable string (the card id): fixes where in the loop this card starts.
  seed?: string;
};

// A stable 0-6 s offset, so a card keeps its place in the flip loop when the
// list around it shifts.
function phase(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return (hash % 60) / 10;
}

const FACE =
  "absolute inset-0 h-full w-full rounded-xl bg-zinc-900 object-cover shadow-2xl ring-1 ring-white/10 [backface-visibility:hidden]";

function Faces({ front, back, alt }: { front: string; back: string; alt: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={front} alt={`${alt} front`} draggable={false} className={FACE} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={back}
        alt={`${alt} back`}
        draggable={false}
        className={`${FACE} [transform:rotateY(180deg)]`}
      />
    </>
  );
}

export function FlipCard({ front, back, alt, autoFlip, className, seed = "" }: Props) {
  const [flipped, setFlipped] = useState(false);

  // On the wall the card sits inside a link, so it must not be a button.
  if (autoFlip) {
    return (
      <div className={`block w-full [perspective:1200px] ${className ?? ""}`}>
        <div
          className="card-auto relative aspect-[1.75/1] w-full [transform-style:preserve-3d]"
          style={{ animationDelay: `-${phase(seed)}s` }}
        >
          <Faces front={front} back={back} alt={alt} />
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={`${alt}, ${flipped ? "back" : "front"} side. Tap to flip.`}
      onClick={() => setFlipped((f) => !f)}
      className={`group block w-full rounded-xl [perspective:1200px] ${className ?? ""}`}
    >
      <div
        className="relative aspect-[1.75/1] w-full [transform-style:preserve-3d]"
        style={{
          transform: `rotateY(${flipped ? 180 : 0}deg)`,
          transition: "transform 700ms var(--ease)",
        }}
      >
        <Faces front={front} back={back} alt={alt} />
      </div>
    </button>
  );
}
