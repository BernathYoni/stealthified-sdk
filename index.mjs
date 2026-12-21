/**
 * Official zero-dependency Node.js SDK for Stealthified (https://stealthified.com)
 * Endpoints:
 *   - POST /v1/humanize ($0.28 / 1,000 input words) — rewrite text + optional live GPTZero headers
 *   - POST /v1/detect   ($0.02 / 1,000 input words) — standalone GPTZero JSON probability report
 */

export class StealthifiedError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {string} body
   */
  constructor(message, status, body = '') {
    super(message);
    this.name = 'StealthifiedError';
    this.status = status;
    this.body = body;
  }
}

/**
 * Parse an optional numeric header value into a number or null.
 * @param {string | null} value
 * @returns {number | null}
 */
function parseOptionalNumber(value) {
  if (value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export class StealthifiedClient {
  /**
   * @param {{ apiKey?: string, baseUrl?: string, timeoutMs?: number, fetchImpl?: typeof fetch }} [options]
   */
  constructor(options = {}) {
    const apiKey = options.apiKey ?? (typeof process !== 'undefined' ? process.env?.STEALTHIFIED_API_KEY : undefined);
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error('StealthifiedClient requires an apiKey (pass { apiKey } or set STEALTHIFIED_API_KEY).');
    }
    this.apiKey = apiKey.trim();
    this.baseUrl = (options.baseUrl || 'https://stealthified.com').replace(/\/+$/, '');
    this.timeoutMs = options.timeoutMs ?? 60_000;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    if (typeof this.fetchImpl !== 'function') {
      throw new Error('Global fetch is unavailable; use Node 18+ or pass a custom fetchImpl.');
    }
  }

  /**
   * Humanize AI-generated prose (20–2,500 words) with optional live GPTZero verification headers.
   * @param {string} text
   * @param {{ detect?: boolean, signal?: AbortSignal }} [options]
   * @returns {Promise<{
   *   text: string,
   *   gptzero: {
   *     humanScore: number | null,
   *     aiScore: number | null,
   *     mixedScore: number | null,
   *     verdict: string | null,
   *   } | null
   * }>}
   */
  async humanize(text, options = {}) {
    if (typeof text !== 'string' || !text.trim()) {
      throw new TypeError('text must be a non-empty string');
    }
    const detect = options.detect ?? true;
    const { signal, cleanup } = this.#createSignal(options.signal);
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/v1/humanize`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, detect }),
        signal,
      });

      const bodyText = await res.text();
      if (!res.ok) {
        throw new StealthifiedError(`Stealthified /v1/humanize failed with HTTP ${res.status}`, res.status, bodyText);
      }

      const humanScore = parseOptionalNumber(res.headers?.get('x-humanize-human-score') ?? null);
      const aiScore = parseOptionalNumber(res.headers?.get('x-humanize-ai-score') ?? null);
      const mixedScore = parseOptionalNumber(res.headers?.get('x-humanize-mixed-score') ?? null);
      const verdict = res.headers?.get('x-humanize-ai-detection') ?? null;

      const hasDetection = humanScore !== null || aiScore !== null || mixedScore !== null || verdict !== null;
      return {
        text: bodyText,
        gptzero: hasDetection ? { humanScore, aiScore, mixedScore, verdict } : null,
      };
    } finally {
      cleanup();
    }
  }

  /**
   * Run a standalone GPTZero AI detection scan (25–2,500 words).
   * @param {string} text
   * @param {{ signal?: AbortSignal }} [options]
   * @returns {Promise<Record<string, unknown>>}
   */
  async detect(text, options = {}) {
    if (typeof text !== 'string' || !text.trim()) {
      throw new TypeError('text must be a non-empty string');
    }
    const { signal, cleanup } = this.#createSignal(options.signal);
    try {
      const res = await this.fetchImpl(`${this.baseUrl}/v1/detect`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
        signal,
      });

      const bodyText = await res.text();
      if (!res.ok) {
        throw new StealthifiedError(`Stealthified /v1/detect failed with HTTP ${res.status}`, res.status, bodyText);
      }
      return JSON.parse(bodyText);
    } finally {
      cleanup();
    }
  }

  /**
   * @param {AbortSignal | undefined} externalSignal
   */
  #createSignal(externalSignal) {
    if (externalSignal) {
      return { signal: externalSignal, cleanup: () => {} };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new Error(`Request timed out after ${this.timeoutMs}ms`)), this.timeoutMs);
    return {
      signal: controller.signal,
      cleanup: () => clearTimeout(timer),
    };
  }
}

export default StealthifiedClient;
