import { useCallback, useSyncExternalStore, type RefObject } from "react";

/** Whether a scrolling box still has content below what it shows: false when everything fits, and at its end. */
export function useMoreBelow(ref: RefObject<HTMLElement | null>): boolean {
  const subscribe = useCallback(
    (update: () => void) => {
      const box = ref.current;
      box?.addEventListener("scroll", update, { passive: true });
      window.addEventListener("resize", update);
      return () => {
        box?.removeEventListener("scroll", update);
        window.removeEventListener("resize", update);
      };
    },
    [ref],
  );
  const read = () => {
    const box = ref.current;
    // A couple of pixels short still counts as the end: zoomed screens round their scroll positions.
    return box !== null && box.scrollHeight - box.clientHeight - box.scrollTop > 2;
  };
  return useSyncExternalStore(subscribe, read, () => false);
}
