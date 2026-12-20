export interface Env {
  AI?: Ai;
  STORY_AI?: string;
  STORY_PROVIDER?: string;
  OLLAMA_API_KEY?: string;
  STAGING_EMAIL_TO?: string;
  OPENAI_API_KEY?: string;
  DB: D1Database;
  ASSETS: Fetcher;
  APP_ENV: "production" | "staging" | "development";
  PUBLIC_ORIGIN: string;
  PARENT_ORIGIN: string;
  FEATURE_FLAGS?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD_HASH?: string;
  IP_HASH_SALT?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  NOTIFY_EMAIL_ENABLED?: string;
  RESEND_API_KEY?: string;
  NOTIFY_EMAIL_TO?: string;
  APPLY_RATE_LIMITER?: RateLimit;
}
export interface RateLimit { limit(o: { key: string }): Promise<{ success: boolean }> }
