// Thin wrapper over expo-speech: audio-session setup, per-language voice
// selection (a distinct voice for each host when the device has one), and a
// token scheme so callbacks from a stopped utterance never fire.

import * as Speech from 'expo-speech';
import { setAudioModeAsync } from 'expo-audio';
import { Platform } from 'react-native';
import type { Lang, Speaker } from '../types';
import { LANG_LOCALE } from '../i18n';

let sessionConfigured = false;

export async function configureAudioSession(): Promise<void> {
  if (sessionConfigured || Platform.OS === 'web') return;
  sessionConfigured = true;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
  } catch (err) {
    console.warn('[speech] audio session setup failed', err);
  }
}

type VoicePair = { A?: string; B?: string };
const voiceCache: Partial<Record<Lang, VoicePair>> = {};

const PREFERRED: Record<Speaker, RegExp> = {
  // Common female/male system voices across iOS, Android and desktop browsers.
  A: /samantha|ava|allison|susan|zoe|tingting|ting-ting|meijia|lili|kyoko|o-ren|yuna|sora|monica|paulina|female|女/i,
  B: /daniel|alex|tom|aaron|fred|evan|nathan|liang|yu-shu|otoya|hattori|minsu|jorge|diego|male|男/i,
};

async function voicesFor(lang: Lang): Promise<VoicePair> {
  const cached = voiceCache[lang];
  if (cached) return cached;
  let pair: VoicePair = {};
  try {
    const all = await Speech.getAvailableVoicesAsync();
    const prefix = lang === 'zh' ? 'zh' : lang;
    let candidates = all.filter((v) => v.language?.toLowerCase().startsWith(prefix));
    if (lang === 'zh') {
      // Prefer Mandarin (mainland) voices over Cantonese / Taiwan.
      const cn = candidates.filter((v) => /zh[-_]cn|cmn/i.test(v.language));
      if (cn.length > 0) candidates = cn;
    }
    const score = (q: unknown) => (String(q).toLowerCase() === 'enhanced' ? 1 : 0);
    candidates.sort((a, b) => score(b.quality) - score(a.quality));
    const a = candidates.find((v) => PREFERRED.A.test(v.name)) ?? candidates[0];
    const b =
      candidates.find((v) => v.identifier !== a?.identifier && PREFERRED.B.test(v.name)) ??
      candidates.find((v) => v.identifier !== a?.identifier);
    pair = { A: a?.identifier, B: b?.identifier };
  } catch {
    // Voice list unavailable — the engine default for the language is used.
  }
  voiceCache[lang] = pair;
  return pair;
}

let currentToken = 0;

export interface SpeakArgs {
  text: string;
  lang: Lang;
  speaker?: Speaker;
  rate: number;
  onDone?: () => void;
  onError?: () => void;
}

/** Speaks a line; resolves to a token. Callbacks only fire if no newer speak/stop happened. */
export async function speak({ text, lang, speaker = 'A', rate, onDone, onError }: SpeakArgs): Promise<number> {
  const token = ++currentToken;
  Speech.stop();
  const voices = await voicesFor(lang);
  if (token !== currentToken) return token;
  const voice = voices[speaker];
  // When both hosts share one voice, shift pitch so they are distinguishable.
  const samevoice = !voices.B || voices.A === voices.B;
  const pitch = speaker === 'B' && samevoice ? 0.88 : speaker === 'A' && samevoice ? 1.08 : 1;
  Speech.speak(text, {
    language: LANG_LOCALE[lang],
    voice,
    rate: Platform.OS === 'ios' ? rate * 0.95 : rate,
    pitch,
    onDone: () => {
      if (token === currentToken) onDone?.();
    },
    onStopped: () => {
      // Stopped by us — ignore.
    },
    onError: () => {
      if (token === currentToken) onError?.();
    },
  });
  return token;
}

export function stopSpeaking(): void {
  currentToken++;
  Speech.stop();
}
