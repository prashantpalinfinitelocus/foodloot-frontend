/**
 * Runs a request and always settles: with its answer, or with `fallback` when it throws (a dropped connection, a
 * firewall page the server action can't read) or when no answer arrives within `timeoutMs`. Screens use it so a
 * lost reply ends in a message instead of a spinner that never stops.
 */
export async function settleWithin<T>(run: () => Promise<T>, timeoutMs: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      run(),
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), timeoutMs);
      }),
    ]);
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
