// Runtime configuration, injected at build time through EXPO_PUBLIC_* env vars
// (see .env.example and eas.json).
//
// Production: set EXPO_PUBLIC_API_URL to your deployed proxy (server/).
//             The DeepSeek key lives only on the server.
// Local dev:  you may instead set EXPO_PUBLIC_DEEPSEEK_API_KEY to call DeepSeek
//             directly. This is honoured ONLY in development builds, because
//             anything in the app bundle can be extracted by users.

export const API_URL: string = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

export const DEV_DEEPSEEK_KEY: string = __DEV__ ? process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY ?? '' : '';

export const DEEPSEEK_BASE_URL = 'https://api.deepseek.com';
export const DEEPSEEK_MODEL = 'deepseek-chat';

export const SUPPORT_EMAIL: string = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? 'support@example.com';
export const PRIVACY_URL: string = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
export const TERMS_URL: string = process.env.EXPO_PUBLIC_TERMS_URL ?? '';

export function aiConfigured(): boolean {
  return Boolean(API_URL || DEV_DEEPSEEK_KEY);
}
