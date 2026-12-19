import type { ReactNode, SVGProps } from "react";

import type { FoodIconName } from "@/constants/food-icons";
import { cn } from "@/lib/utils/cn";

export interface IconProps extends SVGProps<SVGSVGElement> {
  title?: string;
}

function createIcon(displayName: string, paths: ReactNode, strokeWidth = 2) {
  function Icon({ title, className, ...props }: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        role={title ? "img" : undefined}
        aria-hidden={title ? undefined : true}
        className={cn("size-6 shrink-0", className)}
        {...props}
      >
        {title && <title>{title}</title>}
        {paths}
      </svg>
    );
  }
  Icon.displayName = displayName;
  return Icon;
}

export const ArrowLeftIcon = createIcon(
  "ArrowLeftIcon",
  <path d="M20 12H4m0 0 6-6m-6 6 6 6" />,
);

export const CloseIcon = createIcon("CloseIcon", <path d="M5 5l14 14M19 5 5 19" />);

export const MenuIcon = createIcon("MenuIcon", <path d="M2 6.5h20M2 12h20M2 17.5h20" />, 1.6);

export const ChevronRightIcon = createIcon(
  "ChevronRightIcon",
  <path d="m9 5 7 7-7 7" />,
);

export const CheckIcon = createIcon("CheckIcon", <path d="m5 12.5 4.5 4.5L19 7.5" />, 3);

export const HomeIcon = createIcon(
  "HomeIcon",
  <path
    transform="translate(2 2)"
    d="M10 15.5v-2.76M7.25 1.54 2.28 5.41C1.45 6.06.78 7.43.78 8.47v6.84c0 2.14 1.74 3.89 3.88 3.89h10.68c2.14 0 3.88-1.75 3.88-3.88V8.6c0-1.12-.75-2.55-1.66-3.18l-5.7-3.99c-1.29-.9-3.37-.86-4.61.11Z"
  />,
  1.6,
);

export const GiftIcon = createIcon(
  "GiftIcon",
  <path
    transform="translate(2.5 2)"
    d="M16.83 8.12H2.12v7.35c0 2.76.92 3.68 3.68 3.68h7.35c2.76 0 3.68-.92 3.68-3.68V8.12Zm1.4-2.76v.92c0 1.01-.49 1.84-1.84 1.84H2.61C1.2 8.12.77 7.29.77 6.28v-.92c0-1.01.43-1.84 1.84-1.84h13.78c1.35 0 1.84.83 1.84 1.84ZM9.17 3.52H4.1a.88.88 0 0 1 .03-1.19l1.3-1.31a.88.88 0 0 1 1.24 0l2.5 2.5Zm5.72 0H9.82l2.5-2.5a.88.88 0 0 1 1.24 0l1.3 1.31c.33.33.34.85.03 1.19ZM6.69 8.12v4.72c0 .74.81 1.17 1.42.77l.86-.57c.31-.2.71-.2 1.01 0l.82.55c.6.41 1.42-.03 1.42-.76V8.12H6.69Z"
  />,
  1.6,
);

export const AlertIcon = createIcon(
  "AlertIcon",
  <path d="M12 7v6m0 4h.01" />,
  2.75,
);

export const HelpIcon = createIcon(
  "HelpIcon",
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.1M12 17h.01" />
  </>,
);

export const PhoneIcon = createIcon(
  "PhoneIcon",
  <path d="M5 4h3l1.5 4-2 1.2a11 11 0 0 0 5.3 5.3L14 12.5l4 1.5v3a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2Z" />,
  1.75,
);

export const SearchIcon = createIcon(
  "SearchIcon",
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </>,
);

export const SortIcon = createIcon(
  "SortIcon",
  <path d="M8 4v16m0-16L4.5 7.5M8 4l3.5 3.5M16 20V4m0 16-3.5-3.5M16 20l3.5-3.5" />,
  1.75,
);

export const GridIcon = createIcon(
  "GridIcon",
  <>
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
    <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </>,
  1.75,
);

export const ListIcon = createIcon(
  "ListIcon",
  <>
    <rect x="4" y="4.5" width="16" height="6.5" rx="1.5" />
    <rect x="4" y="13" width="16" height="6.5" rx="1.5" />
  </>,
  1.75,
);

export const LockIcon = createIcon(
  "LockIcon",
  <>
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    <circle cx="12" cy="15.5" r="1.5" />
  </>,
);

export const WalletIcon = createIcon(
  "WalletIcon",
  <>
    <path d="M4 7.5V18a2 2 0 0 0 2 2h13a1 1 0 0 0 1-1v-3" />
    <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H16v2.5" />
    <path d="M4 7.5h15a1 1 0 0 1 1 1V11" />
    <path d="M20 11h-4a2.5 2.5 0 0 0 0 5h4v-5Z" />
  </>,
  1.5,
);

export const MailIcon = createIcon(
  "MailIcon",
  <>
    <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
    <path d="m4.5 8 7.5 5 7.5-5" />
  </>,
  1.75,
);

export const QuestionChatIcon = createIcon(
  "QuestionChatIcon",
  <>
    <path d="M5 4h14a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 19 17h-6l-4 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-10A1.5 1.5 0 0 1 5 4Z" />
    <path d="M10 8.6a2 2 0 1 1 2.7 1.9c-.5.2-.7.6-.7 1.1M12 14h.01" />
  </>,
  1.75,
);

export const CopyIcon = createIcon(
  "CopyIcon",
  <>
    <rect x="8.5" y="8.5" width="12" height="12" rx="3" />
    <path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5" />
  </>,
  1.75,
);

/**
 * The support screen's copy glyph, from the design's 44×44 copy button (an 18px glyph centred in the box).
 * The view box is cropped to the glyph so it sits at 18px in any button; `overflow-visible` keeps the
 * stroke's outer half.
 */
export function CopyButtonIcon({ className, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="12 12 18 18"
      fill="none"
      aria-hidden="true"
      className={cn("size-[18px] shrink-0 overflow-visible", className)}
      {...props}
    >
      <path
        d="M24.6 21.81V25.59C24.6 28.74 23.34 30 20.19 30H16.41C13.26 30 12 28.74 12 25.59V21.81C12 18.66 13.26 17.4 16.41 17.4H20.19M24.6 21.81C24.6 18.66 23.34 17.4 20.19 17.4M24.6 21.81V24.6H25.59C28.74 24.6 30 23.34 30 20.19V16.41C30 13.26 28.74 12 25.59 12H21.81C18.66 12 17.4 13.26 17.4 16.41V17.4H20.19"
        stroke="#111111"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const ArrowRightIcon = createIcon("ArrowRightIcon", <path d="M4 12h16m0 0-6-6m6 6-6 6" />);

export const PlusIcon = createIcon("PlusIcon", <path d="M12 5v14M5 12h14" />, 1.75);

export const MinusIcon = createIcon("MinusIcon", <path d="M5 12h14" />, 1.75);

export function CheckBadgeIcon({ className, title, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("size-6 shrink-0", className)}
      {...props}
    >
      {title && <title>{title}</title>}
      <circle cx="12" cy="12" r="11" className="fill-brand" />
      <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const NoodlesIcon = createIcon(
  "NoodlesIcon",
  <>
    <path d="M3 12h18a9 9 0 0 1-18 0Z" />
    <path d="M9 21h6" />
    <path d="M7 12c0-2 1-3 2.5-3S12 10 12 12m-2-3V5m4 7c0-1.5.5-2.5 1.5-2.5" />
    <path d="m13 3 8 2M13 6l8-.5" />
  </>,
  1.5,
);

export const BurgerIcon = createIcon(
  "BurgerIcon",
  <>
    <path d="M4 10a8 5.5 0 0 1 16 0H4Z" />
    <path d="M3 13.5c1.5 0 1.5 1 3 1s1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1" />
    <path d="M4 17h16a2 2 0 0 1-2 3H6a2 2 0 0 1-2-3Z" />
    <path d="M9 7h.01M12 6h.01M15 7h.01" />
  </>,
  1.5,
);

export const PizzaIcon = createIcon(
  "PizzaIcon",
  <>
    <path d="M3 5.5c6-3 12-3 18 0L12 22 3 5.5Z" />
    <path d="M4.5 8.5c5-2.2 10-2.2 15 0" />
    <circle cx="10" cy="11" r="1.2" />
    <circle cx="14" cy="13.5" r="1.2" />
    <circle cx="11.5" cy="16.5" r="1" />
  </>,
  1.5,
);

export const FriesIcon = createIcon(
  "FriesIcon",
  <>
    <path d="M5 10h14l-2 11H7L5 10Z" />
    <path d="M5 10c2 2 4 2.5 7 2.5s5-.5 7-2.5" />
    <path d="M8 10V4l1.5-.5V10m3 0V3.5L14 3v7m2 0V5l1.5.5V10" />
  </>,
  1.5,
);

export const BreadIcon = createIcon(
  "BreadIcon",
  <>
    <path d="M3 17a9 8 0 0 1 18 0v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-1Z" />
    <path d="M9 9.5 7.5 13M12.75 9 12 12.5M16 10l-.5 3.5" />
    <path d="M9 5c.5-1 1.5-1 2 0s1.5 1 2 0" />
  </>,
  1.5,
);

export const FOOD_ICONS = {
  noodles: NoodlesIcon,
  burger: BurgerIcon,
  pizza: PizzaIcon,
  fries: FriesIcon,
  bread: BreadIcon,
} as const satisfies Record<FoodIconName, unknown>;

export type { FoodIconName };
