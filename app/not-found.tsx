import Link from "next/link";

export default function NotFound() {
  return (
    <main className="rise mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-5 py-16 text-center">
      <div
        aria-hidden
        className="flex aspect-[1.75/1] w-56 -rotate-6 items-center justify-center rounded-xl border-2 border-dashed border-zinc-700 bg-zinc-900 text-5xl font-bold tracking-tight text-zinc-600"
      >
        404
      </div>
      <div>
        <p className="eyebrow text-accent">Nothing on this side</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">This card flipped away.</h1>
        <p className="mt-2 text-zinc-400">The link may be wrong, or its owner took the card down.</p>
      </div>
      <div className="flex gap-3">
        <Link href="/new" className="rounded-full bg-accent px-5 py-3 font-semibold text-black">
          Make your own
        </Link>
        <Link href="/wall" className="rounded-full bg-zinc-800 px-5 py-3 font-semibold">
          See the wall
        </Link>
      </div>
    </main>
  );
}
