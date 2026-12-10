import { Suspense } from "react";
import { CardView } from "./card-view";

export default function CardPage() {
  return (
    <Suspense
      fallback={<main className="flex flex-1 items-center justify-center text-zinc-500">Loading…</main>}
    >
      <CardView />
    </Suspense>
  );
}
