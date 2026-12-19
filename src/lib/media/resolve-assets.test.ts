import { describe, expect, it } from "vitest";

import { resolveAssets } from "./resolve-assets";

const media = (id: number, name: string, url: string, width?: number, height?: number) => ({ id, name, url, width, height });

describe("resolveAssets", () => {
  it("takes each asset's URL from the media file with exactly its name, keeping the project's size", () => {
    const assets = resolveAssets([
      media(37, "cap.png", "http://cms.test/uploads/cap_1.png", 64, 60),
      media(38, "bottle-cap.svg", "http://cms.test/uploads/bottle_cap.svg", 117, 106),
      media(29, "cocacolaBottle.png", "http://cms.test/uploads/bottle_2.png", 229, 534),
      media(24, "foodLoot.mp4", "http://cms.test/uploads/food_Loot_3.mp4"),
      media(27, "cokeFoodLoot_light.png", "http://cms.test/uploads/coke_light.png", 86, 81),
      media(25, "homeScreenBanner.png", "http://cms.test/uploads/banner.png", 1991, 790),
      media(41, "crown.png", "http://cms.test/uploads/crown.png", 117, 106),
    ]);

    // The cap is the same art as the Enter code cap: bottle-cap, never the old small cap.png.
    expect(assets.cap).toEqual({ src: "http://cms.test/uploads/bottle_cap.svg", width: 117, height: 106 });
    expect(assets.code.bottleCap?.src).toBe("http://cms.test/uploads/bottle_cap.svg");
    expect(assets.bottleHero?.src).toBe("http://cms.test/uploads/bottle_2.png");
    expect(assets.introVideo).toEqual({ src: "http://cms.test/uploads/food_Loot_3.mp4", width: 0, height: 0 });
    expect(assets.foodLootLogo).toEqual({ src: "http://cms.test/uploads/coke_light.png", width: 184, height: 60 });
    expect(assets.campaignBanner).toEqual({ src: "http://cms.test/uploads/banner.png", width: 393, height: 141 });
    expect(assets.capPlus?.src).toBe("http://cms.test/uploads/crown.png");
  });

  it("finds the redesign images by their upload file names", () => {
    const assets = resolveAssets([
      media(51, "bottle-open.png", "http://cms.test/uploads/bottle_open.png"),
      media(52, "bottle-cap-popped.png", "http://cms.test/uploads/cap_popped.png"),
      media(53, "hero-banner.jpg", "http://cms.test/uploads/hero.jpg"),
      media(57, "hero-banner-desktop.jpg", "http://cms.test/uploads/hero_desktop.jpg"),
      media(54, "loot-glass.png", "http://cms.test/uploads/glass.png"),
      media(55, "bottle-cap.png", "http://cms.test/uploads/bottle_cap.png"),
      media(56, "label-bottle.png", "http://cms.test/uploads/label.png"),
      media(58, "label-animation.mp4", "http://cms.test/uploads/label_animation.mp4"),
    ]);

    expect(assets.landing.bottle).toEqual({ src: "http://cms.test/uploads/bottle_open.png", width: 520, height: 1355 });
    expect(assets.landing.cap?.src).toBe("http://cms.test/uploads/cap_popped.png");
    expect(assets.home.heroBanner).toEqual({ src: "http://cms.test/uploads/hero.jpg", width: 1200, height: 475 });
    expect(assets.home.heroBannerDesktop).toEqual({ src: "http://cms.test/uploads/hero_desktop.jpg", width: 2240, height: 520 });
    expect(assets.home.lootGlass?.src).toBe("http://cms.test/uploads/glass.png");
    expect(assets.code.bottleCap).toEqual({ src: "http://cms.test/uploads/bottle_cap.png", width: 680, height: 613 });
    expect(assets.code.labelBottle?.src).toBe("http://cms.test/uploads/label.png");
    expect(assets.code.labelVideo?.src).toBe("http://cms.test/uploads/label_animation.mp4");
  });

  it("finds the redesign vectors by their upload file names", () => {
    const names = ["bubble-burger", "bubble-noodles", "bubble-fries", "bubble-momo", "bubble-pizza"];
    const assets = resolveAssets([
      ...names.map((name, index) => media(60 + index, `${name}.svg`, `http://cms.test/uploads/${name}.svg`)),
      media(70, "food-loot-wordmark-light.svg", "http://cms.test/uploads/wordmark_light.svg"),
    ]);

    expect(assets.landing.bubbleBurger).toEqual({ src: "http://cms.test/uploads/bubble-burger.svg", width: 85, height: 85 });
    expect(assets.landing.bubblePizza?.src).toBe("http://cms.test/uploads/bubble-pizza.svg");
    expect(assets.wordmarkLight).toEqual({ src: "http://cms.test/uploads/wordmark_light.svg", width: 196, height: 185 });
  });

  it("has no asset (no local fallback) when the media library has no file with that name", () => {
    const assets = resolveAssets([media(1, "lock-old.png", "http://cms.test/lock.png"), media(2, "lockx.jpg", "http://cms.test/lock.jpg")]);
    expect(assets.cap).toBeNull();
    expect(assets.lock).toBeNull();
    expect(assets.bubbles.fries).toBeNull();
  });

  it("fills a slot from the same name in another case or image format", () => {
    expect(resolveAssets([media(1, "Lock.png", "http://cms.test/lock.png")]).lock?.src).toBe("http://cms.test/lock.png");
    expect(resolveAssets([media(2, "lock.jpg", "http://cms.test/lock.jpg")]).lock?.src).toBe("http://cms.test/lock.jpg");
  });

  it("uses the first file when a name repeats", () => {
    const assets = resolveAssets([
      media(40, "pizza.png", "http://cms.test/uploads/pizza_new.png"),
      media(13, "pizza.png", "http://cms.test/uploads/pizza_old.png"),
    ]);
    expect(assets.food.pizza?.src).toBe("http://cms.test/uploads/pizza_new.png");
  });

  it("falls back to the original bottle for a landing bottle that is not uploaded yet", () => {
    const assets = resolveAssets([media(3, "cocacolaBottle.png", "http://cms.test/uploads/bottle.png")]);
    expect(assets.landing.bottle?.src).toBe("http://cms.test/uploads/bottle.png");
  });

  it("draws every food bubble from the SVG art, the same file on the landing page, and never the old PNGs", () => {
    const assets = resolveAssets([
      media(1, "burgerBubble.png", "http://cms.test/uploads/burger_old.png", 71, 71),
      media(2, "foodBubble.png", "http://cms.test/uploads/food_old.png", 50, 50),
      media(3, "bubble-burger.svg", "http://cms.test/uploads/bubble_burger.svg"),
      media(4, "bubble-momo.svg", "http://cms.test/uploads/bubble_momo.svg"),
      media(5, "bubble-noodles.svg", "http://cms.test/uploads/bubble_noodles.svg"),
      media(6, "bubble-pizza.svg", "http://cms.test/uploads/bubble_pizza.svg"),
      media(7, "bubble-fries.svg", "http://cms.test/uploads/bubble_fries.svg"),
    ]);
    expect(assets.bubbles).toEqual({
      noodles: { src: "http://cms.test/uploads/bubble_noodles.svg", width: 85, height: 85 },
      burger: { src: "http://cms.test/uploads/bubble_burger.svg", width: 85, height: 85 },
      pizza: { src: "http://cms.test/uploads/bubble_pizza.svg", width: 85, height: 85 },
      fries: { src: "http://cms.test/uploads/bubble_fries.svg", width: 85, height: 85 },
      food: { src: "http://cms.test/uploads/bubble_momo.svg", width: 85, height: 85 },
    });
    expect(assets.landing.bubbleBurger).toEqual(assets.bubbles.burger);
    expect(assets.landing.bubbleMomo).toEqual(assets.bubbles.food);
    expect(resolveAssets([media(1, "burgerBubble.png", "http://cms.test/uploads/burger_old.png")]).bubbles.burger).toBeNull();
  });

  describe("PNG or SVG under a slot's name", () => {
    const mime = (item: ReturnType<typeof media>, type: string) => ({ ...item, mime: type });

    it("fills a .png slot with an SVG upload of the same name, keeping the slot's size", () => {
      const assets = resolveAssets([mime(media(1, "CocaColaLogo_light.svg", "http://cms.test/uploads/logo.svg"), "image/svg+xml")]);
      expect(assets.logo).toEqual({ src: "http://cms.test/uploads/logo.svg", width: 100, height: 31 });
    });

    it("prefers the SVG when both formats are uploaded, in either order", () => {
      const png = media(1, "CocaColaLogo_light.png", "http://cms.test/uploads/logo.png", 400, 124);
      const svg = media(2, "CocaColaLogo_light.svg", "http://cms.test/uploads/logo.svg");
      expect(resolveAssets([png, svg]).logo?.src).toBe("http://cms.test/uploads/logo.svg");
      expect(resolveAssets([svg, png]).logo?.src).toBe("http://cms.test/uploads/logo.svg");
    });

    it("takes the larger of two raster uploads, and other image types (WebP, JPG) too", () => {
      const small = media(1, "wallet.png", "http://cms.test/uploads/wallet_small.png", 20, 20);
      const large = media(2, "wallet.webp", "http://cms.test/uploads/wallet_large.webp", 60, 60);
      expect(resolveAssets([small, large]).wallet?.src).toBe("http://cms.test/uploads/wallet_large.webp");
      expect(resolveAssets([large, small]).wallet?.src).toBe("http://cms.test/uploads/wallet_large.webp");
      expect(resolveAssets([media(3, "hero-banner.png", "http://cms.test/uploads/hero.png", 2400, 950)]).home.heroBanner?.src)
        .toBe("http://cms.test/uploads/hero.png");
    });

    it("ignores the case of the name, and still matches non-image files exactly", () => {
      const assets = resolveAssets([
        media(1, "COCACOLALOGO_LIGHT.PNG", "http://cms.test/uploads/logo.png", 400, 124),
        media(2, "foodLoot.webm", "http://cms.test/uploads/video.webm"),
      ]);
      expect(assets.logo?.src).toBe("http://cms.test/uploads/logo.png");
      expect(assets.introVideo).toBeNull();
    });
  });
});
