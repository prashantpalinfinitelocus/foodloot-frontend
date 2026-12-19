export interface AssetSource {
  src: string;
  width: number;
  height: number;
}

export interface AssetFile {
  name: string;
  width: number;
  height: number;
}

export const ASSET_FILES = {
  logo: { name: "CocaColaLogo_light.svg", width: 100, height: 31 },
  lock: { name: "lock.svg", width: 56, height: 56 },
  calendarCheck: { name: "calenderCheck.svg", width: 56, height: 56 },
  wordmark: { name: "cokeFoodLoot_dark.svg", width: 184, height: 174 },
  foodLootLogo: { name: "cokeFoodLoot_light.svg", width: 184, height: 60 },
  wordmarkLight: { name: "food-loot-wordmark-light.svg", width: 196, height: 185 },
  bottleHero: { name: "cocacolaBottle.svg", width: 229, height: 534 },
  bottle: { name: "straightBottle.svg", width: 73, height: 192 },
  bottleNoBg: { name: "bgRemovedBottle.svg", width: 31, height: 80 },
  campaignBanner: { name: "homeScreenBanner.svg", width: 393, height: 141 },
  cap: { name: "bottle-cap.svg", width: 117, height: 106 },
  capPlus: { name: "crown.svg", width: 117, height: 106 },
  wallet: { name: "wallet.svg", width: 20, height: 20 },
  stepArrow: { name: "arrow.svg", width: 7, height: 14 },
  // The animation after log-in. Phones play the portrait one; from 768px the landscape one, and none until it is uploaded.
  introVideo: { name: "foodLoot.mp4", width: 0, height: 0 },
  introVideoDesktop: { name: "foodLoot-desktop.mp4", width: 0, height: 0 },

  food: {
    burger: { name: "burger.svg", width: 47, height: 50 },
    dumplings: { name: "dumplings.svg", width: 48, height: 40 },
    glass: { name: "glassPhoto.svg", width: 76, height: 97 },
    pizza: { name: "pizza.svg", width: 64, height: 60 },
  },

  support: {
    phone: { name: "phone.svg", width: 28, height: 28 },
    mail: { name: "mail.svg", width: 28, height: 28 },
    help: { name: "help.svg", width: 28, height: 28 },
  },

  // Redesign imagery. Upload each to the Strapi media library under this file name (any image format; see below).
  landing: {
    bottle: { name: "bottle-open.svg", width: 520, height: 1355 },
    cap: { name: "bottle-cap-popped.svg", width: 520, height: 1355 },
    bubbleBurger: { name: "bubble-burger.svg", width: 85, height: 85 },
    bubbleNoodles: { name: "bubble-noodles.svg", width: 85, height: 85 },
    bubbleFries: { name: "bubble-fries.svg", width: 85, height: 85 },
    bubbleMomo: { name: "bubble-momo.svg", width: 85, height: 85 },
    bubblePizza: { name: "bubble-pizza.svg", width: 85, height: 85 },
  },

  home: {
    heroBanner: { name: "hero-banner.jpg", width: 1200, height: 475 },
    // The wide desktop banner (from 768px). Until it is uploaded, desktop shows hero-banner in Figma's 1120 × 372 box.
    heroBannerDesktop: { name: "hero-banner-desktop.jpg", width: 2240, height: 520 },
    lootGlass: { name: "loot-glass.svg", width: 376, height: 564 },
  },

  code: {
    bottleCap: { name: "bottle-cap.svg", width: 680, height: 613 },
    labelBottle: { name: "label-bottle.svg", width: 121, height: 320 },
    // The bottle turning and its label opening, on the Enter code card. Until it is uploaded, the drawn one shows.
    labelVideo: { name: "label-animation.mp4", width: 1920, height: 1080 },
  },



  bubbles: {
    noodles: { name: "bubble-noodles.svg", width: 85, height: 85 },
    burger: { name: "bubble-burger.svg", width: 85, height: 85 },
    pizza: { name: "bubble-pizza.svg", width: 85, height: 85 },
    fries: { name: "bubble-fries.svg", width: 85, height: 85 },
    food: { name: "bubble-momo.svg", width: 85, height: 85 },
  },
} as const satisfies Record<string, AssetFile | Record<string, AssetFile>>;

type AssetFiles = typeof ASSET_FILES;

export type Asset = AssetSource | null;

export type Assets = {
  [K in keyof AssetFiles]: AssetFiles[K] extends { name: string } ? Asset : { [P in keyof AssetFiles[K]]: Asset };
};

/** The Points celebration's falling food (Figma "Icon pile (physics)"): red line icons shipped with the app in `public/images/food-icons`. */
export const FOOD_ICONS = {
  momo: { src: "/images/food-icons/food-icon-momo.svg", width: 52, height: 52 },
  glass: { src: "/images/food-icons/food-icon-glass.svg", width: 55, height: 55 },
  cap: { src: "/images/food-icons/food-icon-cap.svg", width: 55, height: 55 },
  burger: { src: "/images/food-icons/food-icon-burger.svg", width: 56, height: 56 },
  noodles: { src: "/images/food-icons/food-icon-noodles.svg", width: 56, height: 56 },
  bottle: { src: "/images/food-icons/food-icon-bottle.svg", width: 54, height: 54 },
  pizza: { src: "/images/food-icons/food-icon-pizza.svg", width: 53, height: 53 },
  fries: { src: "/images/food-icons/food-icon-fries.svg", width: 56, height: 56 },
  drumstick: { src: "/images/food-icons/food-icon-drumstick.svg", width: 50, height: 50 },
  cone: { src: "/images/food-icons/food-icon-cone.svg", width: 53, height: 53 },
  donut: { src: "/images/food-icons/food-icon-donut.svg", width: 52, height: 52 },
  taco: { src: "/images/food-icons/food-icon-taco.svg", width: 54, height: 54 },
} as const satisfies Record<string, AssetSource>;

export type FoodIconName = keyof typeof FOOD_ICONS;
