/**
 * The floating "Buy now" (Figma "05 · Home · Buy now"): the stores its radial menu links to, in the order they fan
 * out. Logos are the Figma badges, shipped with the app in `public/images/buy-now`.
 *
 * `radius` and `angle` place each badge around the close button, as in Figma at 393px wide: the inner ring 84px out,
 * the outer one 150px, the angle in degrees counter-clockwise from pointing right (90° is straight up). Desktop draws
 * the same layout 1.25× larger.
 */
export interface BuyNowStore {
  /** Also the store's name in the analytics. */
  id: string;
  name: string;
  href: string;
  logo: string;
  radius: number;
  angle: number;
}

export const BUY_NOW_BOTTLE = { src: "/images/buy-now/coke-bottle.webp", width: 96, height: 183 } as const;

export const BUY_NOW_STORES: readonly BuyNowStore[] = [
  {
    id: "blinkit",
    name: "Blinkit",
    href: "https://blinkit.com/s/?q=coca%20cola",
    logo: "/images/buy-now/blinkit.webp",
    radius: 84,
    angle: 95,
  },
  {
    id: "amazon",
    name: "Amazon",
    href: "https://www.amazon.in/s?k=coca+cola",
    logo: "/images/buy-now/amazon.webp",
    radius: 84,
    angle: 135,
  },
  {
    id: "bigbasket",
    name: "BigBasket",
    href: "https://www.bigbasket.com/ps/?q=coca%20cola",
    logo: "/images/buy-now/bigbasket.webp",
    radius: 84,
    angle: 175,
  },
  {
    id: "flipkart",
    name: "Flipkart",
    href: "https://www.flipkart.com/search?q=coca%20cola&marketplace=GROCERY",
    logo: "/images/buy-now/flipkart.webp",
    radius: 150,
    angle: 108,
  },
  {
    id: "swiggy_instamart",
    name: "Swiggy Instamart",
    href: "https://www.swiggy.com/instamart/search?query=coca%20cola",
    logo: "/images/buy-now/instamart.webp",
    radius: 150,
    angle: 142,
  },
  {
    id: "zepto",
    name: "Zepto",
    href: "https://www.zeptonow.com/search?query=coca%20cola",
    logo: "/images/buy-now/zepto.webp",
    radius: 150,
    angle: 176,
  },
];
