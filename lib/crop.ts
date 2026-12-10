// Card crop geometry. The frame is 1 unit wide and 1/CARD_RATIO high;
// x and y move the photo from its centered "cover" position, in frame widths.
export const CARD_RATIO = 1.75;
export const MAX_ZOOM = 3;

export type Rotation = 0 | 90 | 180 | 270;

export type Crop = { zoom: number; x: number; y: number; rotate: Rotation };

export const DEFAULT_CROP: Crop = { zoom: 1, x: 0, y: 0, rotate: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const clampZoom = (zoom: number) => clamp(zoom, 1, MAX_ZOOM);

// The photo's size after the owner's quarter turns.
export function orientedSize(width: number, height: number, rotate: Rotation) {
  return rotate % 180 === 0 ? { width, height } : { width: height, height: width };
}

// width and height are the photo's size after rotation (see orientedSize).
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

// Canvas transform that draws the unrotated bitmap, rotated and cropped,
// straight onto the output: no full-size rotated copy, which would exceed
// the canvas limit of mobile browsers for a large photo.
function photoTransform(
  width: number,
  height: number,
  crop: Crop,
  outWidth: number,
): [number, number, number, number, number, number] {
  const size = orientedSize(width, height, crop.rotate);
  const g = cropGeometry(size.width, size.height, crop);
  const k = outWidth * g.scale;
  const tx = g.left * outWidth;
  const ty = g.top * outWidth;
  switch (crop.rotate) {
    case 90:
      return [0, k, -k, 0, k * height + tx, ty];
    case 180:
      return [-k, 0, 0, -k, k * width + tx, k * height + ty];
    case 270:
      return [0, -k, k, 0, tx, k * width + ty];
    default:
      return [k, 0, 0, k, tx, ty];
  }
}

// Same geometry as the preview, so what the owner sees is what gets uploaded.
export async function cropToJpeg(file: File, crop: Crop, outWidth = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = Math.round(outWidth / CARD_RATIO);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.setTransform(...photoTransform(bitmap.width, bitmap.height, crop, outWidth));
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      "image/jpeg",
      0.85,
    ),
  );
}
