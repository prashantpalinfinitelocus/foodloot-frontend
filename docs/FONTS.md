# Brand fonts

The design uses two licensed families that are not in this repository:

| Family | Files (put in `public/fonts/`) | Used for |
| --- | --- | --- |
| `TCCC-UnityText` | `TCCC-UnityText-Regular.woff2`, `-Medium.woff2`, `-Bold.woff2` | body, buttons, labels |
| `Better With Bold` | `BetterWithBold.woff2` | display headings |

`public/fonts/brand-fonts.css` holds the `@font-face` rules (`font-display: swap`). The Tailwind stacks in
`tailwind.config.mts` list the brand family first and fall back to Montserrat / Playfair Display, so nothing changes
until the files exist.

To activate: add the files, then build with `NEXT_PUBLIC_BRAND_FONTS=true`. The stylesheet is only linked when that
flag is on, so deployments without the files make no failing font requests and log no console errors. Never commit
the font files.
