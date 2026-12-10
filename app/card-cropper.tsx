"use client";

import { useEffect, useRef, useState } from "react";
import { CARD_RATIO, type Crop, cropGeometry } from "@/lib/crop";

type Props = {
  file: File;
  label: string;
  crop: Crop;
  onCrop: (crop: Crop) => void;
};

export function CardCropper({ file, label, crop, onCrop }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const [photo, setPhoto] = useState<{ url: string; width: number; height: number } | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let live = true;
    // createImageBitmap applies EXIF orientation, like the export does.
    createImageBitmap(file).then((bitmap) => {
      if (!live) return;
      url = URL.createObjectURL(file);
      setPhoto({ url, width: bitmap.width, height: bitmap.height });
      bitmap.close();
    });
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  const g = photo ? cropGeometry(photo.width, photo.height, crop) : null;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!g) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, x: g.x, y: g.y };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    const frame = frameRef.current;
    if (!start || !frame || !photo) return;
    const width = frame.clientWidth;
    const next = {
      ...crop,
      x: start.x + (e.clientX - start.px) / width,
      y: start.y + (e.clientY - start.py) / width,
    };
    const clamped = cropGeometry(photo.width, photo.height, next);
    onCrop({ ...crop, x: clamped.x, y: clamped.y });
  }

  function onPointerUp() {
    drag.current = null;
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={frameRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative aspect-[1.75/1] w-full cursor-grab touch-none overflow-hidden rounded-xl bg-zinc-900 ring-2 ring-accent active:cursor-grabbing"
      >
        {photo && g && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.url}
            alt={label}
            draggable={false}
            className="pointer-events-none absolute max-w-none select-none"
            style={{
              width: `${g.drawnW * 100}%`,
              left: `${g.left * 100}%`,
              top: `${g.top * CARD_RATIO * 100}%`,
            }}
          />
        )}
        <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs">
          {label} · drag to fit
        </span>
      </div>
      <input
        type="range"
        min={1}
        max={3}
        step={0.01}
        value={crop.zoom}
        onChange={(e) => onCrop({ ...crop, zoom: Number(e.target.value) })}
        aria-label={`${label} zoom`}
        className="accent-accent"
      />
    </div>
  );
}
