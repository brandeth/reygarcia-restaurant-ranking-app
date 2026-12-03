import { MAX_PHOTO_BYTES, PHOTO_SIDE, THUMB_SIDE } from "./photo-limits";

export type PreparedPhoto = { photo: Blob; thumb: Blob };

/** What a form should do with the photo when it saves. */
export type PhotoChange = { kind: "keep" } | { kind: "remove" } | ({ kind: "replace" } & PreparedPhoto);

/**
 * Shrinks a chosen image in the browser and re-saves it as JPEG (the one format
 * every browser can write). Uploads stay small on a phone connection, and
 * redrawing drops the metadata, including where the photo was taken.
 * Throws if the browser can't read the file as an image.
 */
export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const image = await createImageBitmap(file);
  try {
    const { width, height } = image;
    const scale = Math.min(1, PHOTO_SIDE / Math.max(width, height));
    const full = draw(image, [0, 0, width, height], Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));

    const side = Math.min(width, height);
    const square = draw(image, [(width - side) / 2, (height - side) / 2, side, side], THUMB_SIDE, THUMB_SIDE);

    let photo = await toJpeg(full, 0.82);
    if (photo.size > MAX_PHOTO_BYTES) photo = await toJpeg(full, 0.6);
    return { photo, thumb: await toJpeg(square, 0.8) };
  } finally {
    image.close();
  }
}

function draw(image: ImageBitmap, [sx, sy, sw, sh]: number[], width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  // JPEG has no transparency: without this, clear areas turn black.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, sx, sy, sw, sh, 0, 0, width, height);
  return canvas;
}

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No image data"))), "image/jpeg", quality),
  );
}

export function appendPhoto(formData: FormData, change: PhotoChange) {
  if (change.kind === "remove") formData.set("removePhoto", "1");
  if (change.kind === "replace") {
    formData.set("photo", change.photo, "photo.jpg");
    formData.set("photoThumb", change.thumb, "thumb.jpg");
  }
}
