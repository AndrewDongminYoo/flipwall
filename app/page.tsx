"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LatestCards } from "@/app/latest-cards";
import { newOwnerToken, saveOwnerToken, shrinkToJpeg, supabase } from "@/lib/supabase";

function PhotoPicker({
  label,
  file,
  onPick,
}: {
  label: string;
  file: File | null;
  onPick: (f: File | null) => void;
}) {
  const preview = file ? URL.createObjectURL(file) : null;
  return (
    <label className="flex aspect-[1.75/1] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-accent">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt={label} className="h-full w-full object-cover" />
      ) : (
        <>
          <span className="text-3xl">📷</span>
          <span className="mt-1 text-sm">{label}</span>
        </>
      )}
      <input
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0] ?? null)}
      />
    </label>
  );
}

export default function Home() {
  const router = useRouter();
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ready = front && back && name.trim().length > 0 && !busy;

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!front || !back) return;
    setBusy(true);
    setError(null);
    try {
      const id = crypto.randomUUID();
      const paths = [`${id}/front.jpg`, `${id}/back.jpg`];
      const blobs = await Promise.all([shrinkToJpeg(front), shrinkToJpeg(back)]);
      for (const [i, path] of paths.entries()) {
        const { error } = await supabase.storage
          .from("cards")
          .upload(path, blobs[i], { contentType: "image/jpeg" });
        if (error) throw error;
      }
      const token = newOwnerToken();
      const { error } = await supabase.rpc("create_card", {
        card: id,
        card_name: name.trim(),
        card_tagline: tagline.trim() || null,
        token,
      });
      if (error) throw error;
      saveOwnerToken(id, token);
      router.push(`/c/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-10">
      <header>
        <h1 className="text-4xl font-bold tracking-tight">
          Flip <span className="text-accent">Wall</span>
        </h1>
        <p className="mt-2 text-zinc-400">
          Snap both sides of a paper card. Get a link anyone can flip — and watch it
          land on the live wall.
        </p>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-4">
        <PhotoPicker label="Front" file={front} onPick={setFront} />
        <PhotoPicker label="Back" file={back} onPick={setBack} />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="Your name"
          className="rounded-lg bg-zinc-900 px-4 py-3 outline-none ring-accent focus:ring-2"
        />
        <input
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          maxLength={80}
          placeholder="One line about you (optional)"
          className="rounded-lg bg-zinc-900 px-4 py-3 outline-none ring-accent focus:ring-2"
        />
        <button
          disabled={!ready}
          className="rounded-lg bg-accent px-4 py-3 font-semibold text-black disabled:opacity-40"
        >
          {busy ? "Uploading…" : "Put it on the wall"}
        </button>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </form>

      <LatestCards />

      <Link href="/wall" className="text-center text-sm text-zinc-400 underline">
        Open the live wall →
      </Link>
    </main>
  );
}
