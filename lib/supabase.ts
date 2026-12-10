import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export type Card = {
  id: string;
  created_at: string;
  name: string;
  tagline: string | null;
  front_path: string;
  back_path: string;
  claps: number;
};

export function photoUrl(path: string): string {
  return supabase.storage.from("cards").getPublicUrl(path).data.publicUrl;
}

// Phone photos are large and may be HEIC; the browser decodes them,
// and we re-encode to a small JPEG that fits the bucket limit.
export async function shrinkToJpeg(file: File, maxSide = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      "image/jpeg",
      0.85,
    ),
  );
}
