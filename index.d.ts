export declare class StealthifiedError extends Error {
  status: number;
  body: string;
  constructor(message: string, status: number, body?: string);
}

export interface StealthifiedClientOptions {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export interface GptZeroHeaderScore {
  humanScore: number | null;
  aiScore: number | null;
  mixedScore: number | null;
  verdict: string | null;
}

export interface HumanizeResult {
  text: string;
  gptzero: GptZeroHeaderScore | null;
}

export interface HumanizeOptions {
  detect?: boolean;
  signal?: AbortSignal;
}

export interface DetectOptions {
  signal?: AbortSignal;
}

export declare class StealthifiedClient {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly timeoutMs: number;
  constructor(options?: StealthifiedClientOptions);
  humanize(text: string, options?: HumanizeOptions): Promise<HumanizeResult>;
  detect(text: string, options?: DetectOptions): Promise<Record<string, unknown>>;
}

export default StealthifiedClient;
