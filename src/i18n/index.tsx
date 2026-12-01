import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { getLocales } from 'expo-localization';
import type { Lang } from '../types';
import { en, type Dict } from './en';
import { zh } from './zh';
import { ja } from './ja';
import { ko } from './ko';
import { es } from './es';

export type TKey = keyof Dict;
export type TParams = Record<string, string | number>;

const DICTS: Record<Lang, Dict> = { en, zh, ja, ko, es };

export const LANG_NATIVE: Record<Lang, string> = {
  zh: '中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
  es: 'Español',
};

/** BCP-47 tags used for TTS and Intl formatting. */
export const LANG_LOCALE: Record<Lang, string> = {
  zh: 'zh-CN',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  es: 'es-ES',
};

export function deviceLang(): Lang {
  try {
    const locales = getLocales();
    for (const l of locales) {
      const code = (l.languageCode ?? '').toLowerCase();
      if (code === 'zh' || code === 'en' || code === 'ja' || code === 'ko' || code === 'es') {
        return code;
      }
    }
  } catch {
    // fall through
  }
  return 'en';
}

export function resolveLang(pref: Lang | 'system'): Lang {
  return pref === 'system' ? deviceLang() : pref;
}

export function translate(lang: Lang, key: TKey, params?: TParams): string {
  const template = DICTS[lang][key] ?? en[key] ?? String(key);
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`,
  );
}

interface I18nValue {
  lang: Lang;
  locale: string;
  t: (key: TKey, params?: TParams) => string;
}

const I18nContext = createContext<I18nValue>({
  lang: 'en',
  locale: 'en-US',
  t: (key, params) => translate('en', key, params),
});

export function I18nProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = useCallback((key: TKey, params?: TParams) => translate(lang, key, params), [lang]);
  const value = useMemo(() => ({ lang, locale: LANG_LOCALE[lang], t }), [lang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nValue {
  return useContext(I18nContext);
}

/** "3 min", "1 h 20 min" style durations. */
export function fmtMinutes(t: I18nValue['t'], totalMin: number): string {
  const m = Math.max(0, Math.round(totalMin));
  if (m < 60) return t('unit.min', { n: m });
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? t('unit.h', { n: h }) : t('unit.hmin', { h, m: r });
}

export function fmtDate(locale: string, iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(locale, { month: 'short', day: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}
