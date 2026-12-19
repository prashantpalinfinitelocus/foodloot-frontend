/**
 * Whether an image is an SVG, from its MIME type when known, else its URL or file name (any case, ignoring a
 * `?query` or `#hash`). Used wherever the code would treat a vector differently, so a slot takes PNG and SVG alike.
 */
export function isSvgImage(src: string, mime?: string | null): boolean {
  if (mime) return mime.toLowerCase() === "image/svg+xml";
  return /\.svg$/i.test(src.split(/[?#]/, 1)[0] ?? "");
}
