export type ActionResult<TData, TCode extends string = string> =
  | { ok: true; data: TData }
  | {
      ok: false;
      error: {
        code: TCode;
        message: string;
        retryAfterSeconds?: number;
        /** Wrong code tries left today (code entry only). */
        triesLeft?: number;
      };
    };
