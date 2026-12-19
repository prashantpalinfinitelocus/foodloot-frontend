/**
 * Desktop pop-ups (sheets and dialogs) keep their Figma size down to 961px-tall windows, then scale down with the
 * window so they never fill half of a laptop screen: `--pz` is the scale, set on the pop-up's `<dialog>`; its card
 * applies it with `zoom` (which also shrinks every px length on the card, max-widths included).
 */
export const POPUP_SCALE =
  "md:[--pz:1] dlow:[--pz:.92] dxshort:[--pz:.88] dxxshort:[--pz:.84] dxxxshort:[--pz:.8] dtiny:[--pz:.76]";

/**
 * The log-in / OTP / sign-up pop-up (Dialog): its Figma frames (D-01 to D-03) are 900px tall, so it keeps its size
 * down to 881px and then shrinks so the card and its bottle stay ~57% of the window, as in those frames.
 */
export const DIALOG_SCALE =
  "md:[--pz:1] dxshort:[--pz:.97] dxxshort:[--pz:.92] dxxxshort:[--pz:.85] dtiny:[--pz:.8]";

/** For the pop-up's card: scales it by `--pz` on desktop. */
export const POPUP_ZOOM = "md:[zoom:var(--pz)]";
