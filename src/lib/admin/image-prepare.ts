import { imageTypeOf } from "./image-validation";

/** Longest side of a rasterised SVG. Logos are shown at most ~110px; 512 stays sharp on 4x screens. */
export const SVG_RASTER_SIZE = 512;

export const UPLOAD_FAILED = "The upload didn't go through. Try again, or use a PNG, JPG or WebP picture.";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The SVG could not be read."));
    img.src = src;
  });
}

/**
 * SVG uploads are refused by the load balancer's firewall (Cloud Armor), so an SVG is turned into a PNG here, in the browser,
 * before it is sent. Every other type goes through untouched.
 */
export async function prepareImageForUpload(file: File): Promise<File> {
  if (imageTypeOf(file) !== "image/svg+xml") return file;
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const natural = { w: img.naturalWidth || SVG_RASTER_SIZE, h: img.naturalHeight || SVG_RASTER_SIZE };
    const scale = SVG_RASTER_SIZE / Math.max(natural.w, natural.h);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(natural.w * scale));
    canvas.height = Math.max(1, Math.round(natural.h * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't convert SVG pictures.");
    context.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The SVG could not be converted.");
    return new File([blob], file.name.replace(/\.svg$/i, "") + ".png", { type: "image/png" });
  } finally {
    URL.revokeObjectURL(url);
  }
}
