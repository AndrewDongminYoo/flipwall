import { ImageResponse } from "next/og";
import { photoUrl, supabase } from "@/lib/supabase";

export const alt = "A paper card on Flip Wall: tap to flip it";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BG = "#0b0b0f";
const ACCENT = "#3ecf8e";

// Fetch a photo as a data URL, so a missing photo falls back instead of
// failing the whole image.
async function photoData(path: string): Promise<string | null> {
  const res = await fetch(photoUrl(path)).catch(() => null);
  if (!res?.ok) return null;
  const bytes = Buffer.from(await res.arrayBuffer());
  return `data:image/jpeg;base64,${bytes.toString("base64")}`;
}

// Card names are often Korean, which the built-in font cannot draw: the
// image carries only the photos and Latin text, and the page title carries
// the name.
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: card } = await supabase
    .from("cards")
    .select("front_path, back_path")
    .eq("id", id)
    .maybeSingle();
  const [front, back] = card
    ? await Promise.all([photoData(card.front_path), photoData(card.back_path)])
    : [null, null];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `radial-gradient(120% 90% at 30% 20%, #16161c 0%, ${BG} 60%)`,
          color: "#f4f4f5",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ position: "relative", display: "flex", width: 720, height: 630 }}>
          {back && (
            <img
              src={back}
              alt=""
              width={560}
              height={320}
              style={{
                position: "absolute",
                left: 150,
                top: 70,
                borderRadius: 20,
                transform: "rotate(7deg)",
                opacity: 0.85,
                boxShadow: "0 30px 60px rgba(0,0,0,0.6)",
              }}
            />
          )}
          {front ? (
            <img
              src={front}
              alt=""
              width={600}
              height={343}
              style={{
                position: "absolute",
                left: 70,
                top: 200,
                borderRadius: 22,
                transform: "rotate(-5deg)",
                boxShadow: `0 40px 80px rgba(0,0,0,0.7), 0 0 0 3px ${ACCENT}`,
              }}
            />
          ) : (
            <div
              style={{
                position: "absolute",
                left: 90,
                top: 150,
                width: 560,
                height: 320,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 22,
                border: `4px dashed ${ACCENT}`,
                transform: "rotate(-5deg)",
                fontSize: 64,
                letterSpacing: 12,
                color: ACCENT,
              }}
            >
              FLIP
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            paddingRight: 70,
            flex: 1,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", fontSize: 22, letterSpacing: 5, color: ACCENT }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: ACCENT, marginRight: 14 }} />
            LIVE PAPER CARD
          </div>
          <div style={{ display: "flex", fontSize: 92, fontWeight: 700, letterSpacing: -3, marginTop: 12 }}>
            Flip&nbsp;<span style={{ color: ACCENT }}>Wall</span>
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#a1a1aa", marginTop: 18, lineHeight: 1.3 }}>
            {front ? "Tap to flip this card, then put yours on the wall." : "Snap both sides of a paper card."}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
