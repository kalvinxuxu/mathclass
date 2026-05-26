import { createHash } from "node:crypto";

export function computeTextHash(text, voice, speed, emotion) {
  const input = JSON.stringify({ text, voice, speed, emotion });
  return createHash("sha256").update(input).digest("hex").slice(0, 16);
}

export class TtsHashCache {
  #index = new Map();

  get(text, voice, speed, emotion) {
    const hash = computeTextHash(text, voice, speed, emotion);
    const entry = this.#index.get(hash);
    return entry?.audioPath || null;
  }

  set(text, voice, speed, emotion, audioPath) {
    const hash = computeTextHash(text, voice, speed, emotion);
    this.#index.set(hash, { audioPath, setAt: Date.now() });
  }

  has(text, voice, speed, emotion) {
    return this.get(text, voice, speed, emotion) !== null;
  }

  clear() {
    this.#index.clear();
  }

  get size() {
    return this.#index.size;
  }
}