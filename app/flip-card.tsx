"use client";

import { useState } from "react";

type Props = {
  front: string;
  back: string;
  alt: string;
  autoFlip?: boolean;
  className?: string;
  delay?: number;
};

export function FlipCard({ front, back, alt, autoFlip, className, delay = 0 }: Props) {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      aria-label={`${alt} — tap to flip`}
      onClick={() => setFlipped((f) => !f)}
      className={`group block w-full [perspective:1200px] ${className ?? ""}`}
    >
      <div
        className={`relative aspect-[1.75/1] w-full transition-transform duration-700 [transform-style:preserve-3d] ${
          autoFlip ? "animate-[flip_6s_ease-in-out_infinite]" : ""
        }`}
        style={
          autoFlip
            ? { animationDelay: `${delay}s` }
            : { transform: `rotateY(${flipped ? 180 : 0}deg)` }
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={front}
          alt={`${alt} front`}
          className="absolute inset-0 h-full w-full rounded-xl object-cover shadow-2xl [backface-visibility:hidden]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={back}
          alt={`${alt} back`}
          className="absolute inset-0 h-full w-full rounded-xl object-cover shadow-2xl [backface-visibility:hidden] [transform:rotateY(180deg)]"
        />
      </div>
    </button>
  );
}
