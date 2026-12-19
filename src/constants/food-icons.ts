export const FOOD_ICON_NAMES = ["noodles", "burger", "pizza", "fries", "bread"] as const;

export type FoodIconName = (typeof FOOD_ICON_NAMES)[number];
