<div align="center">

<img src="docs/social-preview.png" alt="Flip Wall: snap both sides of a paper card, flip it live on the big screen" width="100%">

# Flip Wall

**Your paper card, live on the big screen.**

Snap the front and back of a paper card. Get a link anyone can flip. Watch it land on the live wall, next to everyone else's.

![Status](https://img.shields.io/badge/status-event%20ended%20·%20demo%20offline-71717a?style=for-the-badge)

![Supabase](https://img.shields.io/badge/Supabase-Storage%20·%20Database%20·%20Realtime-3ecf8e?logo=supabase&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/deployed%20on-Vercel-000000?logo=vercel)

Built solo in 90 minutes at **Supabase Builder Day Seoul**, 10 December 2026.

</div>

> [!NOTE]
> Supabase Builder Day Seoul ended on 10 December 2026, and the live demo is offline: its Vercel deployment and Supabase project were deleted, together with every published card.
> The recorded demo below shows how it worked. To run your own copy, see [Run locally](#run-locally).

---

## See it in 30 seconds

<div align="center">
<img src="docs/media/demo.gif" alt="Pick two photos, crop them to card shape, publish, flip the card, clap, and see it on the wall" width="80%">

<sub>Full-quality video: <a href="docs/media/demo.mp4"><code>docs/media/demo.mp4</code></a></sub>
</div>

1. **Snap** the front and the back of a paper card with your phone.
2. **Crop**: drag and zoom each photo inside a card-shaped frame.
3. **Publish**: you get a page at `/c/<id>` that anyone can open, tap to flip, and clap for.
4. **Watch** it pop onto the wall at `/`, the big-screen wall that flips every card on its own and shows a QR code to join.

## Screenshots

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/media/home-mobile.png" alt="Home page on a phone"><br><sub><b>Home</b>: two photo slots</sub></td>
    <td width="33%" align="center"><img src="docs/media/crop.png" alt="Card-shaped crop frame with a zoom slider"><br><sub><b>Crop</b>: drag to fit, slide to zoom</sub></td>
    <td width="33%" align="center"><img src="docs/media/card-front.png" alt="Card page showing the front"><br><sub><b>Card page</b>: tap to flip</sub></td>
  </tr>
  <tr>
    <td colspan="3" align="center"><img src="docs/media/wall.png" alt="The live wall with auto-flipping cards and a QR code"><br><sub><b>The wall</b>: every card, live, for the big screen</sub></td>
  </tr>
</table>

## How it works

```mermaid
flowchart LR
  phone["📱 Phone<br/>pick + crop two photos"]
  storage[("Storage<br/>cards bucket")]
  rpc["create_card()<br/>SQL function"]
  db[("Database<br/>cards table")]
  rt(("Realtime"))
  wall["🖥️ /wall<br/>big screen"]
  page["🔗 /c/&lt;id&gt;<br/>flip + clap"]

  phone -- "JPEG front + back" --> storage
  phone -- "name, line, owner token" --> rpc --> db
  db -- "INSERT / UPDATE / DELETE" --> rt
  rt --> wall
  rt --> page
  page -- "clap()" --> db
```

The photos are cropped and encoded in the browser, so the original image never leaves the phone.
Every screen listens to the same table: a new card lands on the wall the moment it is published, and a clap on one phone updates the count on every other screen.

## How it uses Supabase

| Feature | What it does here |
| --- | --- |
| **Storage** | The public `cards` bucket holds each card's front and back photo. Uploads are limited to JPEG under 2 MB. |
| **Database** | The `cards` table stores the name, one line, the photo paths and the claps. Row Level Security allows public reads only: every write goes through a SQL function. |
| **Realtime** | `/wall`, the strip on the home page and each card page subscribe to `INSERT`, `UPDATE` and `DELETE` on `cards`. |

### No accounts, still safe

- **`create_card(card, card_name, card_tagline, token)`** inserts the card and pins its photo paths to the card's own folder, so a card cannot point at someone else's photos.
- **The owner token** is a random 256-bit value that stays in the creating browser's `localStorage`. The database keeps only its SHA-256 hash, in a table with RLS on and no policies.
- **`delete_card(card, token)`** deletes the card only when the hash matches. The photos of a deleted card can then be removed; the photos of a live card cannot.
- **`clap(card)`** is the only way to change the count, so nobody can set it to 9,999.
- Card pages are marked `noindex`, because a business card can carry a phone number.

The schema is in [`supabase/migrations/`](supabase/migrations/).

## Pages

| Route | What you see |
| --- | --- |
| `/` | The live wall: every card, auto-flipping, with a button and a QR code to add yours. |
| `/c/[id]` | The flippable card with clap and share buttons. The browser that made the card can delete it. Shared links preview with the card's own photos. |
| `/new` | Take or pick the two photos, crop each to card shape, add a name and a line, publish. The latest cards flip below the form. |
| `/wall` | The same live wall, for a projector. |

## Run locally

You need [Bun](https://bun.sh) and a Supabase project.

```bash
bun install
cp .env.example .env.local   # fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
supabase link --project-ref <your-project-ref>
supabase db push             # applies supabase/migrations/
bun run dev
```

Open <http://localhost:3000> for the wall, and <http://localhost:3000/new> on a phone to add a card.

## Built with

[Supabase](https://supabase.com) · [Next.js](https://nextjs.org) · [React](https://react.dev) · [Tailwind CSS](https://tailwindcss.com) · [Vercel](https://vercel.com) · [node-qrcode](https://github.com/soldair/node-qrcode)

More screenshots and the demo video are in [`docs/media/`](docs/media/README.md).

<div align="center">
<sub>Made at Supabase Builder Day Seoul, 10 December 2026</sub>
</div>
