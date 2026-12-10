# Flip Wall

Snap the front and back of a paper card, get a link anyone can flip, and watch it land on a live wall.

Built solo at Supabase Builder Day Seoul (2026-12-10).

## How it uses Supabase

- **Storage**: the `cards` bucket holds the front and back photos, shrunk to JPEG in the browser.
- **Database**: the `cards` table stores each card; Row Level Security allows public reads and inserts only.
- **Realtime**: `/wall` shows new cards the moment they are added, and claps update live on every screen.
- A `clap(card)` SQL function increments the count, so clients cannot set it directly.

The schema is in `supabase/migrations/`.

## Pages

- `/`: take or pick the two photos, add a name, publish.
- `/c/[id]`: the flippable card, with clap and share buttons.
- `/wall`: every card, auto-flipping, for a big screen.

## Run locally

```bash
bun install
cp .env.example .env.local   # fill in the Supabase URL and anon key
bun run dev
```
