// One translator shared by every route. Providers refuse callers that ask too
// often, so each text is sent once, few requests run at a time, and a refusal
// stops all requests for a while. Callers get `ok: false` with the original
// text when nothing was translated, so the UI can say so.
//
// Provider, from the environment:
//   LIBRETRANSLATE_URL      documented API, e.g. a self-hosted http://localhost:5000
//   LIBRETRANSLATE_API_KEY  only if that server asks for one
//   TRANSLATE=off           never translate
//   (nothing set)           Google's free endpoint: undocumented, rate-limited

const NON_LATIN = /[Ѐ-ӿ֐-ࣿיִ-﷿ﹰ-ﻼ]/;

const BLOCK_MS = 10 * 60_000; // after a refusal, doubling each time
const BLOCK_MAX_MS = 2 * 3_600_000;
const FAILURE_LIMIT = 3; // timeouts or server errors in a row
const FAILURE_PAUSE_MS = 60_000;

export interface Translation {
  text: string;
  ok: boolean; // false: this is the untranslated original
}

export class ProviderError extends Error {
  status: number;
  retryAfterMs: number;
  constructor(status: number, retryAfterMs = 0) {
    super(`translation provider answered ${status}`);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

export type Send = (text: string) => Promise<string>;

export function needsTranslation(text: string): boolean {
  return NON_LATIN.test(text);
}

export function createTranslator(
  send: Send,
  { now = Date.now, concurrency = 4, cacheMax = 5000 }: { now?: () => number; concurrency?: number; cacheMax?: number } = {},
) {
  const cache = new Map<string, Translation>();
  const inFlight = new Map<string, Promise<Translation>>();
  const waiting: (() => void)[] = [];
  let running = 0;
  let pausedUntil = 0;
  let refusals = 0;
  let failures = 0;

  function remember(text: string, result: Translation) {
    cache.set(text, result);
    if (cache.size > cacheMax) cache.delete(cache.keys().next().value as string);
  }

  function onError(text: string, err: unknown) {
    const status = err instanceof ProviderError ? err.status : 0;
    if (status === 400 || status === 413 || status === 414) {
      // This text will never be accepted; the provider itself is fine.
      remember(text, { text, ok: false });
    } else if (status === 403 || status === 429) {
      if (now() < pausedUntil) return; // already counted by a parallel request
      const wait = Math.min(BLOCK_MS * 2 ** refusals, BLOCK_MAX_MS);
      refusals++;
      pausedUntil = now() + Math.max(wait, (err as ProviderError).retryAfterMs);
      console.warn(`Translation refused (${status}); pausing for ${Math.round((pausedUntil - now()) / 60_000)} min`);
    } else if (++failures >= FAILURE_LIMIT) {
      failures = 0;
      pausedUntil = Math.max(pausedUntil, now() + FAILURE_PAUSE_MS);
    }
  }

  async function run(text: string, urgent: boolean): Promise<Translation> {
    if (!urgent && running >= concurrency) await new Promise<void>(resolve => waiting.push(resolve));
    running++;
    try {
      if (now() < pausedUntil) return { text, ok: false };
      const out = await send(text);
      if (!out) throw new Error('empty translation');
      refusals = 0;
      failures = 0;
      const result = { text: out, ok: true };
      remember(text, result);
      return result;
    } catch (err) {
      onError(text, err);
      return { text, ok: false };
    } finally {
      running--;
      waiting.shift()?.();
    }
  }

  // `urgent` skips the queue: sirens must not wait behind Telegram posts.
  // `foreign` marks text known to be foreign although its script is Latin (Spanish).
  return function translate(text: string, { urgent = false, foreign = false } = {}): Promise<Translation> {
    if (!text || !(foreign || needsTranslation(text))) return Promise.resolve({ text, ok: true });
    const known = cache.get(text);
    if (known) return Promise.resolve(known);
    if (now() < pausedUntil) return Promise.resolve({ text, ok: false });
    const pending = inFlight.get(text);
    if (pending && !urgent) return pending;
    const job = run(text, urgent).finally(() => {
      if (inFlight.get(text) === job) inFlight.delete(text);
    });
    inFlight.set(text, job);
    return job;
  };
}

async function readJson(res: Response): Promise<unknown> {
  if (!res.ok) {
    const seconds = Number(res.headers.get('retry-after'));
    throw new ProviderError(res.status, seconds > 0 ? seconds * 1000 : 0);
  }
  return res.json();
}

export function libreTranslate(baseUrl: string, apiKey?: string): Send {
  const url = `${baseUrl.replace(/\/+$/, '')}/translate`;
  return async text => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text, source: 'auto', target: 'en', format: 'text', ...(apiKey ? { api_key: apiKey } : {}) }),
      signal: AbortSignal.timeout(15_000), // a small self-hosted server is slow
      cache: 'no-store',
    });
    const { translatedText } = (await readJson(res)) as { translatedText?: unknown };
    return typeof translatedText === 'string' ? translatedText : '';
  };
}

const google: Send = async text => {
  // POST, because a long post does not fit in a URL.
  const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t', {
    method: 'POST',
    headers: { 'User-Agent': 'IronSight/1.0' },
    body: new URLSearchParams({ q: text }),
    signal: AbortSignal.timeout(5_000),
    cache: 'no-store',
  });
  const body = (await readJson(res)) as [[string | null][]];
  return body[0].map(part => part[0] ?? '').join('');
};

export function translatorFromEnv(env: Record<string, string | undefined>) {
  if (env.TRANSLATE?.toLowerCase() === 'off') {
    return (text: string, { foreign = false }: { urgent?: boolean; foreign?: boolean } = {}): Promise<Translation> =>
      Promise.resolve({ text, ok: !text || !(foreign || needsTranslation(text)) });
  }
  return env.LIBRETRANSLATE_URL
    ? createTranslator(libreTranslate(env.LIBRETRANSLATE_URL, env.LIBRETRANSLATE_API_KEY), { concurrency: 2 })
    : createTranslator(google);
}

// Each route is bundled separately, so the cache and the pause live on
// globalThis to be shared between them.
const shared = globalThis as { __ironsightTranslate?: ReturnType<typeof createTranslator> };
export const translate = (shared.__ironsightTranslate ??= translatorFromEnv(process.env));
