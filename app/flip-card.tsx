"use client";

import { useEffect, useRef, useState } from "react";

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

// glare: each face carries a .card-sheen overlay that follows the pointer.
function Faces({ front, back, alt, glare }: { front: string; back: string; alt: string; glare?: boolean }) {
  return (
    <>
      <div className="absolute inset-0 [backface-visibility:hidden]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={front} alt={`${alt} front`} draggable={false} className={FACE} />
        {glare && <span aria-hidden className="card-sheen rounded-xl" />}
      </div>
      <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={back} alt={`${alt} back`} draggable={false} className={FACE} />
        {glare && <span aria-hidden className="card-sheen rounded-xl" />}
      </div>
    </>
  );
}

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function FlipCard({ front, back, alt, autoFlip, className, seed = "" }: Props) {
  const [flipped, setFlipped] = useState(false);
  const tiltRef = useRef<HTMLDivElement>(null);

  // The card arrives with a half turn, like a card dealt onto the table.
  useEffect(() => {
    if (autoFlip || reducedMotion()) return;
    tiltRef.current?.animate(
      [
        { transform: "translateY(48px) rotateX(24deg) rotateY(-120deg) scale(0.8)", opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 1200, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  }, [autoFlip]);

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

  // Tilt toward the mouse, with a glare that slides across the card.
  // Set straight on the element: no re-render per pointer move.
  function onPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const el = tiltRef.current;
    // Touch already flips on tap; tilting under a finger only gets in the way.
    if (!el || e.pointerType !== "mouse" || reducedMotion()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.transition = "transform 120ms ease-out";
    el.style.transform = `rotateX(${(0.5 - py) * 14}deg) rotateY(${(px - 0.5) * 18}deg) scale(1.03)`;
    el.style.setProperty("--sheen", "1");
    el.style.setProperty("--sheen-x", `${(1 - px) * 100}%`);
  }

  function onPointerLeave() {
    const el = tiltRef.current;
    if (!el) return;
    el.style.transition = "transform 700ms var(--ease)";
    el.style.transform = "";
    el.style.setProperty("--sheen", "0");
  }

  return (
    <button
      type="button"
      aria-label={`${alt}, ${flipped ? "back" : "front"} side. Tap to flip.`}
      onClick={() => setFlipped((f) => !f)}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`group block w-full rounded-xl [perspective:1200px] ${className ?? ""}`}
    >
      <div ref={tiltRef} className="relative w-full [transform-style:preserve-3d]">
        <div
          className="relative aspect-[1.75/1] w-full [transform-style:preserve-3d]"
          style={{
            transform: `rotateY(${flipped ? 180 : 0}deg)`,
            transition: "transform 700ms var(--ease)",
          }}
        >
          <Faces front={front} back={back} alt={alt} glare />
        </div>
      </div>
    </button>
  );
}
