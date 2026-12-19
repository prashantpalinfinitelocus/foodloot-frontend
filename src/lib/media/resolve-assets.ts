import { ASSET_FILES, type AssetFile, type AssetSource, type Assets } from "@/constants/assets";
import type { MediaDto } from "@/types/media";

import { isSvgImage } from "./image-format";

/** Image types one slot accepts interchangeably: `logo.png`, `logo.svg` and `logo.webp` all fill the `logo.png` slot. */
const IMAGE_EXTENSION = /\.(svg|png|jpe?g|webp|avif|gif)$/i;

/** The name a media file is matched on: no image extension, any case. Other files (the intro video) match exactly. */
function slotKey(name: string): string {
  return name.trim().replace(IMAGE_EXTENSION, "").toLowerCase();
}

function isVector(item: MediaDto): boolean {
  return isSvgImage(item.name, item.mime) || isSvgImage(item.url);
}

/** Which of two uploads for one slot to show: an SVG (sharp at any size), else the one with more pixels. */
function preferred(current: MediaDto, candidate: MediaDto): MediaDto {
  if (isVector(current) !== isVector(candidate)) return isVector(candidate) ? candidate : current;
  return (candidate.width ?? 0) > (current.width ?? 0) ? candidate : current;
}

/**
 * The upload for a slot, whatever its format: PNG, JPG, WebP or SVG under the slot's file name. The size stays the
 * project's (the slot's layout size); SVGs and large uploads are drawn sharp at that size.
 */
function toSource(file: AssetFile, media: Map<string, MediaDto>): AssetSource | null {
  const item = media.get(slotKey(file.name));
  return item?.url ? { src: item.url, width: file.width, height: file.height } : null;
}

export function resolveAssets(items: readonly MediaDto[]): Assets {
  const media = new Map<string, MediaDto>();
  for (const item of items) {
    const key = slotKey(item.name);
    const current = media.get(key);
    media.set(key, current ? preferred(current, item) : item);
  }

  const resolved: Record<string, AssetSource | null | Record<string, AssetSource | null>> = {};
  for (const [key, value] of Object.entries(ASSET_FILES)) {
    resolved[key] =
      "name" in value
        ? toSource(value as AssetFile, media)
        : Object.fromEntries(
            Object.entries(value as Record<string, AssetFile>).map(([name, file]) => [name, toSource(file, media)]),
          );
  }
  return withLandingFallbacks(resolved as Assets);
}

/**
 * The redesigned landing bottle may not be uploaded yet (it has its own file name). Until it is, the landing uses the
 * original bottle instead of an empty stage. The food bubbles need no fallback: everywhere they are the same SVGs.
 */
function withLandingFallbacks(assets: Assets): Assets {
  const { landing } = assets;
  return { ...assets, landing: { ...landing, bottle: landing.bottle ?? assets.bottleHero } };
}
