// Card crop geometry. The frame is 1 unit wide and 1/CARD_RATIO high;
// x and y move the photo from its centered "cover" position, in frame widths.
export const CARD_RATIO = 1.75;

export type Crop = { zoom: number; x: number; y: number };

export const DEFAULT_CROP: Crop = { zoom: 1, x: 0, y: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function cropGeometry(width: number, height: number, crop: Crop) {
  const frameH = 1 / CARD_RATIO;
  const scale = Math.max(1 / width, frameH / height) * crop.zoom;
  const drawnW = width * scale;
  const drawnH = height * scale;
  const maxX = (drawnW - 1) / 2;
  const maxY = (drawnH - frameH) / 2;
  const x = clamp(crop.x, -maxX, maxX);
  const y = clamp(crop.y, -maxY, maxY);
  return {
    scale,
    drawnW,
    frameH,
    x,
    y,
    left: (1 - drawnW) / 2 + x,
    top: (frameH - drawnH) / 2 + y,
  };
}

// Same geometry as the preview, so what the owner sees is what gets uploaded.
export async function cropToJpeg(file: File, crop: Crop, outWidth = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const g = cropGeometry(bitmap.width, bitmap.height, crop);
  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = Math.round(outWidth / CARD_RATIO);
  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      -g.left / g.scale,
      -g.top / g.scale,
      1 / g.scale,
      g.frameH / g.scale,
      0,
      0,
      canvas.width,
      canvas.height,
    );
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      "image/jpeg",
      0.85,
    ),
  );
}
