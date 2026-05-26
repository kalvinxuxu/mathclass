export class TtsProvider {
  #primary;
  #fallbacks;

  constructor(primaryFn, fallbackFns = []) {
    this.#primary = primaryFn;
    this.#fallbacks = fallbackFns;
  }

  async synthesize(text) {
    try {
      return await this.#primary(text);
    } catch (primaryErr) {
      const isRetryable =
        primaryErr.status === 429 ||
        primaryErr.status === 503 ||
        primaryErr.message?.includes?.("timeout");

      if (!isRetryable) {
        throw primaryErr;
      }

      for (const fallback of this.#fallbacks) {
        try {
          return await fallback(text);
        } catch {
          // try next fallback
        }
      }

      throw primaryErr;
    }
  }
}