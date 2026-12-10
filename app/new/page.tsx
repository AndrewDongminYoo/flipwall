"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CardCropper } from "@/app/card-cropper";
import { LatestCards } from "@/app/latest-cards";
import { type Crop, cropToJpeg, DEFAULT_CROP } from "@/lib/crop";
import { newOwnerToken, saveOwnerToken, supabase } from "@/lib/supabase";

function PhotoPicker({
  label,
  file,
  crop,
  onPick,
  onCrop,
}: {
  label: string;
  file: File | null;
  crop: Crop;
  onPick: (f: File) => void;
  onCrop: (c: Crop) => void;
}) {
  const input = (
    <input
      type="file"
      accept="image/*"
      capture="environment"
      className="sr-only"
      onChange={(e) => {
        const picked = e.target.files?.[0];
        if (picked) onPick(picked);
        // Lets the same file be picked again after a retake.
        e.target.value = "";
      }}
    />
  );

  if (!file) {
    return (
      <label className="relative flex aspect-[1.75/1] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-900 text-zinc-400 transition-colors hover:border-accent has-[:focus-visible]:border-accent">
        <span className="text-3xl">📷</span>
        <span className="mt-1 text-sm">{label}</span>
        {input}
      </label>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <CardCropper file={file} label={label} crop={crop} onCrop={onCrop} />
      <label className="relative cursor-pointer self-start text-sm text-zinc-400 underline has-[:focus-visible]:text-accent">
        Retake {label.toLowerCase()}
        {input}
      </label>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [frontCrop, setFrontCrop] = useState<Crop>(DEFAULT_CROP);
  const [backCrop, setBackCrop] = useState<Crop>(DEFAULT_CROP);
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
      const blobs = await Promise.all([
        cropToJpeg(front, frontCrop),
        cropToJpeg(back, backCrop),
      ]);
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
      console.error(err);
      setError(
        navigator.onLine
          ? "Couldn't put your card on the wall. Try again."
          : "You're offline. Reconnect and try again.",
      );
      setBusy(false);
    }
  }

  const hint = !front
    ? "Add the front photo"
    : !back
      ? "Add the back photo"
      : name.trim().length === 0
        ? "Add your name"
        : "Your card will be public on the wall. You can delete it from this browser.";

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
        <PhotoPicker
          label="Front"
          file={front}
          crop={frontCrop}
          onPick={(f) => {
            setFront(f);
            setFrontCrop(DEFAULT_CROP);
          }}
          onCrop={setFrontCrop}
        />
        <PhotoPicker
          label="Back"
          file={back}
          crop={backCrop}
          onPick={(f) => {
            setBack(f);
            setBackCrop(DEFAULT_CROP);
          }}
          onCrop={setBackCrop}
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          aria-label="Your name"
          autoComplete="name"
          placeholder="Your name"
          className="rounded-lg bg-zinc-900 px-4 py-3 outline-none ring-accent focus:ring-2"
        />
        <input
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          maxLength={80}
          aria-label="One line about you (optional)"
          placeholder="One line about you (optional)"
          className="rounded-lg bg-zinc-900 px-4 py-3 outline-none ring-accent focus:ring-2"
        />
        <button
          disabled={!ready}
          className="rounded-lg bg-accent px-4 py-3 font-semibold text-black disabled:opacity-40"
        >
          {busy ? "Uploading…" : "Put it on the wall"}
        </button>
        {error ? (
          <p role="alert" className="text-center text-sm text-red-400">
            {error}
          </p>
        ) : (
          <p className="text-center text-sm text-zinc-500">{hint}</p>
        )}
      </form>

      <LatestCards />

      <Link href="/wall" className="text-center text-sm text-zinc-400 underline">
        Open the live wall →
      </Link>
    </main>
  );
}
