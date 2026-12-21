/** iPhone, iPod or iPad (an iPad asks for the desktop site, so it says "Macintosh" but has a touch screen). */
export function isIos(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iP(hone|od|ad)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

/** The gap between two characters nearest to `x`: 0 is before the first, `widths.length` after the last. */
export function caretIndexAt(x: number, textStart: number, widths: readonly number[]): number {
  let edge = textStart;
  for (const [index, width] of widths.entries()) {
    if (x < edge + width / 2) return index;
    edge += width;
  }
  return widths.length;
}
