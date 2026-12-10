# Flip Wall

Snap the front and back of a paper card, get a link anyone can flip, and watch it land on a live wall.

Built solo at Supabase Builder Day Seoul (2026-12-10).

## How it uses Supabase

- **Storage**: the `cards` bucket holds the front and back photos, cropped to card shape and encoded as JPEG in the browser.
- **Database**: the `cards` table stores each card; Row Level Security allows public reads, and every write goes through the SQL functions below.
- **Realtime**: `/wall` shows new cards the moment they are added, and claps update live on every screen.
- A `clap(card)` SQL function increments the count, so clients cannot set it directly.
- Cards are created only through `create_card`, which stores a SHA-256 hash of a random owner token kept in the creating browser; `delete_card` needs that token, and the photos of a deleted card can then be removed from Storage.

The schema is in `supabase/migrations/`.

Screenshots and a 33-second demo video are in [`docs/media/`](docs/media/README.md).

## Pages

- `/`: take or pick the two photos, drag and zoom each one to card shape, add a name, publish.
- `/c/[id]`: the flippable card, with clap and share buttons; the browser that made the card can delete it.
- `/wall`: every card, auto-flipping, for a big screen.

## Run locally

```bash
bun install
cp .env.example .env.local   # fill in the Supabase URL and anon key
bun run dev
```
