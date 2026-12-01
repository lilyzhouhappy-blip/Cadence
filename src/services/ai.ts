// AI service layer. All model calls go through `chat()`, which talks either to
// our own proxy (production) or — in dev builds only — straight to DeepSeek.

import { API_URL, DEEPSEEK_BASE_URL, DEEPSEEK_MODEL, DEV_DEEPSEEK_KEY } from '../config/env';
import type { Course, CoursePrefs, DialogueLine, Lang, QuizQuestion } from '../types';
import { SECTION_COUNT, CATEGORY_IDS } from '../data/catalog';

// ---- Errors ---------------------------------------------------------------

export type AIErrorKind =
  | 'not_configured'
  | 'network'
  | 'timeout'
  | 'rate_limited'
  | 'server'
  | 'parse'
  | 'refused'
  | 'aborted';

export class AIError extends Error {
  kind: AIErrorKind;
  constructor(kind: AIErrorKind, message?: string) {
    super(message ?? kind);
    this.kind = kind;
  }
}

export function isAIError(e: unknown): e is AIError {
  return e instanceof AIError;
}

// ---- Core call ------------------------------------------------------------

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ChatOptions {
  json?: boolean;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

async function chatOnce(messages: ChatMessage[], opts: ChatOptions): Promise<string> {
  let url: string;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const body: Record<string, unknown> = {
    messages,
    temperature: opts.temperature ?? 0.7,
    max_tokens: opts.maxTokens ?? 800,
  };
  if (opts.json) body.response_format = { type: 'json_object' };

  if (API_URL) {
    url = `${API_URL}/v1/chat`;
    headers['X-Client'] = 'cadence-app';
  } else if (DEV_DEEPSEEK_KEY) {
    url = `${DEEPSEEK_BASE_URL}/chat/completions`;
    headers.Authorization = `Bearer ${DEV_DEEPSEEK_KEY}`;
    body.model = DEEPSEEK_MODEL;
  } else {
    throw new AIError('not_configured', 'AI backend is not configured');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? 45000);
  let timedOut = false;
  const onTimeout = () => {
    timedOut = true;
  };
  controller.signal.addEventListener('abort', onTimeout);
  const onExternalAbort = () => controller.abort();
  opts.signal?.addEventListener('abort', onExternalAbort);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    if (opts.signal?.aborted) throw new AIError('aborted');
    if (timedOut) throw new AIError('timeout');
    throw new AIError('network', err instanceof Error ? err.message : String(err));
  } finally {
    clearTimeout(timeout);
    opts.signal?.removeEventListener('abort', onExternalAbort);
  }

  if (res.status === 429) throw new AIError('rate_limited');
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new AIError('server', `HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  const json = await res.json().catch(() => null);
  const content: string | undefined = json?.choices?.[0]?.message?.content;
  if (!content) throw new AIError('server', 'Empty response');
  return content.trim();
}

/** One automatic retry on transient failures. */
async function chat(messages: ChatMessage[], opts: ChatOptions = {}): Promise<string> {
  try {
    return await chatOnce(messages, opts);
  } catch (err) {
    if (isAIError(err) && (err.kind === 'network' || err.kind === 'server')) {
      if (opts.signal?.aborted) throw new AIError('aborted');
      await new Promise((r) => setTimeout(r, 1200));
      return chatOnce(messages, opts);
    }
    throw err;
  }
}

function parseJSON<T = any>(raw: string): T {
  const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as T;
      } catch {
        // fall through
      }
    }
    throw new AIError('parse', 'Could not parse model output');
  }
}

// ---- Prompt helpers -------------------------------------------------------

const LANG_NAME: Record<Lang, string> = {
  zh: 'Simplified Chinese (简体中文)',
  en: 'English',
  ja: 'Japanese (日本語)',
  ko: 'Korean (한국어)',
  es: 'Spanish (Español)',
};

const SAFETY =
  'Safety: never produce sexual content, hate, harassment, content that encourages self-harm or violence, ' +
  'or step-by-step instructions for weapons, drugs, malware or other illegal or dangerous activities. ' +
  'For medical, legal or financial topics, stay educational and general and avoid personalised advice.';

const GOAL_DESC: Record<string, string> = {
  quick: 'get a quick working understanding, enough to hold a conversation',
  solid: 'build a solid, structured mental model',
  exam: 'prepare for an exam or interview — emphasise frequently asked points and concrete cases',
  solve: 'solve one specific problem they have',
};
const LEVEL_DESC: Record<string, string> = {
  zero: 'complete beginner, never heard of it',
  aware: 'has heard of it but cannot explain it',
  practice: 'has hands-on experience but no structure',
  senior: 'experienced, wants depth beyond the basics',
};
const CONTEXT_DESC: Record<string, string> = {
  commute: 'listening on a commute — keep segments self-contained',
  sleep: 'winding down before bed — calm, slow, gentle pacing',
  pocket: 'spare minutes — short, punchy segments',
  focus: 'focused listening session — can go deeper',
};
const STYLE_DESC: Record<string, string> = {
  casual: 'casual and warm, like two friends chatting, light humour',
  polished: 'polished teaching — clear structure, the expert leads',
  dry: 'direct and efficient — minimal small talk, fast pace',
};

function learnerProfile(p: CoursePrefs): string {
  const parts = [
    p.goal && `Goal: ${GOAL_DESC[p.goal]}.`,
    p.level && `Level: ${LEVEL_DESC[p.level]}.`,
    p.context && `Context: ${CONTEXT_DESC[p.context]}.`,
    `Tone: ${STYLE_DESC[p.style]}.`,
    p.extra && `Learner notes: ${p.extra.slice(0, 400)}`,
  ];
  return parts.filter(Boolean).join('\n');
}

const SECTION_MINUTES = {
  short: [3, 5],
  medium: [5, 8],
  long: [7, 10],
} as const;

// ---- Public API -----------------------------------------------------------

export interface GeneratedOutline {
  title: string;
  summary: string;
  category: string;
  sections: { title: string; goal: string; durationMin: number }[];
}

export async function generateOutline(
  topic: string,
  prefs: CoursePrefs,
  signal?: AbortSignal,
): Promise<GeneratedOutline> {
  const count = SECTION_COUNT[prefs.length];
  const [minM, maxM] = SECTION_MINUTES[prefs.length];
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          'You design audio courses delivered as a two-host podcast. ' +
          SAFETY +
          '\nIf the requested topic violates the safety rules, respond with {"refused": true, "reason": string} only.\n' +
          'Otherwise respond with JSON only:\n' +
          '{"title": string, "summary": string, "category": string, "sections": [{"title": string, "goal": string, "durationMin": number}]}\n' +
          `Write every string in ${LANG_NAME[prefs.language]}.\n` +
          `Return exactly ${count} sections that build on each other, from foundations to application. ` +
          'title: a catchy course title, max 40 characters. summary: 1-2 sentences on what the learner gets. ' +
          `category: one of ${CATEGORY_IDS.join(', ')}. ` +
          `Section title: max 40 characters. goal: one sentence, what the learner walks away with. durationMin: ${minM}-${maxM}.`,
      },
      { role: 'user', content: `Topic: ${topic.slice(0, 500)}\n${learnerProfile(prefs)}` },
    ],
    { json: true, temperature: 0.7, maxTokens: 1200, timeoutMs: 60000, signal },
  );
  const parsed = parseJSON(raw);
  if (parsed?.refused) throw new AIError('refused', String(parsed.reason ?? ''));
  const sections = Array.isArray(parsed?.sections) ? parsed.sections : [];
  if (sections.length === 0) throw new AIError('parse', 'No sections');
  return {
    title: String(parsed.title || topic).slice(0, 80),
    summary: String(parsed.summary ?? ''),
    category: CATEGORY_IDS.includes(parsed.category) ? parsed.category : 'other',
    sections: sections.slice(0, 10).map((s: any) => ({
      title: String(s?.title ?? '').slice(0, 80),
      goal: String(s?.goal ?? ''),
      durationMin: clamp(Number(s?.durationMin) || minM, 2, 20),
    })),
  };
}

/** Suggest one extra section to append to an outline. */
export async function suggestSection(
  topic: string,
  prefs: CoursePrefs,
  existing: string[],
  signal?: AbortSignal,
): Promise<{ title: string; goal: string; durationMin: number }> {
  const [minM, maxM] = SECTION_MINUTES[prefs.length];
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          'You extend an audio course outline with ONE new section that is not covered yet. ' +
          SAFETY +
          '\nRespond with JSON only: {"title": string, "goal": string, "durationMin": number}. ' +
          `Write in ${LANG_NAME[prefs.language]}. durationMin: ${minM}-${maxM}.`,
      },
      { role: 'user', content: `Topic: ${topic}\nExisting sections:\n- ${existing.join('\n- ')}` },
    ],
    { json: true, temperature: 0.8, maxTokens: 300, signal },
  );
  const p = parseJSON(raw);
  if (!p?.title) throw new AIError('parse');
  return { title: String(p.title).slice(0, 80), goal: String(p.goal ?? ''), durationMin: clamp(Number(p.durationMin) || minM, 2, 20) };
}

function targetLines(durationMin: number): number {
  return clamp(Math.round(durationMin * 7), 14, 70);
}

function sanitizeLines(lines: any[], solo = false): DialogueLine[] {
  return lines
    .map((l: any) => ({
      speaker: (!solo && l?.speaker === 'B' ? 'B' : 'A') as 'A' | 'B',
      text: String(l?.text ?? '').trim(),
      complex: Boolean(l?.complex) || undefined,
    }))
    .filter((l) => l.text.length > 0);
}

export async function generateDialogue(
  course: Course,
  sectionIndex: number,
  signal?: AbortSignal,
): Promise<DialogueLine[]> {
  const section = course.sections[sectionIndex];
  const prev = course.sections[sectionIndex - 1];
  const next = course.sections[sectionIndex + 1];
  const n = targetLines(section.durationMin);
  const isFirst = sectionIndex === 0;
  const isLast = sectionIndex === course.sections.length - 1;
  const solo = course.prefs.format === 'solo';

  const cast = solo
    ? 'You write scripts for an educational single-host podcast.\n' +
      '- The only speaker is Maya (speaker "A"), the expert: knowledgeable, concrete, uses vivid examples and analogies.\n' +
      '- Keep it engaging without a second voice: pose the questions a smart beginner would ask and then answer them, anticipate objections, and summarise key points. Split the narration into short paragraphs, one per line.\n'
    : 'You write scripts for an educational two-host podcast.\n' +
      '- Speaker A is Maya, the expert: knowledgeable, concrete, uses vivid examples and analogies.\n' +
      '- Speaker B is Theo, the curious learner: asks the questions a smart beginner would ask, pushes back, summarises in his own words.\n';

  const raw = await chat(
    [
      {
        role: 'system',
        content:
          cast +
          'The script must teach real, accurate substance — specific facts, mechanisms, numbers where well established, worked examples. No filler, no generic motivational talk. ' +
          'If you are not sure a specific figure is accurate, describe it qualitatively instead of inventing it.\n' +
          'Lines are spoken aloud by text-to-speech: no markdown, no emoji, no stage directions, no URLs, spell out symbols. Keep each line under 60 words.\n' +
          'Mark lines that introduce a dense or tricky concept with "complex": true (2-4 per script).\n' +
          SAFETY +
          (solo
            ? '\nRespond with JSON only: {"lines": [{"speaker": "A", "text": string, "complex"?: boolean}]}\n'
            : '\nRespond with JSON only: {"lines": [{"speaker": "A" | "B", "text": string, "complex"?: boolean}]}\n') +
          `Write all lines in ${LANG_NAME[course.prefs.language]}. ` +
          (solo ? 'The host is named Maya.' : 'Use the names Maya and Theo.'),
      },
      {
        role: 'user',
        content:
          `Course: ${course.title} (topic: ${course.topic})\n` +
          `This episode: section ${sectionIndex + 1} of ${course.sections.length} — "${section.title}". Goal: ${section.goal}\n` +
          (prev ? `Previous section (already covered, recap in one line at most): "${prev.title}"\n` : '') +
          (next ? `Next section (tease it at the end): "${next.title}"\n` : '') +
          (isFirst
            ? solo
              ? 'This is the very first episode: open with a short hook and have Maya introduce herself in one line.\n'
              : 'This is the very first episode: open with a short hook and introduce both hosts in one line each.\n'
            : '') +
          (isLast ? 'This is the final episode: end with a concise recap of the whole course.\n' : '') +
          learnerProfile(course.prefs) +
          `\nLength: about ${n} lines (roughly ${section.durationMin} minutes spoken).`,
      },
    ],
    { json: true, temperature: 0.8, maxTokens: 7000, timeoutMs: 150000, signal },
  );
  const parsed = parseJSON(raw);
  const lines = sanitizeLines(Array.isArray(parsed?.lines) ? parsed.lines : [], solo);
  if (lines.length < 4) throw new AIError('parse', 'Dialogue too short');
  return lines;
}

function contextSnippet(lines: DialogueLine[], upTo: number, count = 8): string {
  const start = Math.max(0, upTo - count + 1);
  return lines
    .slice(start, upTo + 1)
    .map((l) => `${l.speaker === 'A' ? 'Maya' : 'Theo'}: ${l.text}`)
    .join('\n');
}

export interface AskTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function askQuestion(
  course: Course,
  sectionIndex: number,
  lines: DialogueLine[],
  lineIndex: number,
  history: AskTurn[],
  question: string,
  signal?: AbortSignal,
): Promise<string> {
  const section = course.sections[sectionIndex];
  return chat(
    [
      {
        role: 'system',
        content:
          'You are Maya, the expert host of an educational podcast. The listener paused the episode to ask you a question. ' +
          'Answer directly and accurately in 2-5 sentences of plain spoken prose (no markdown, no lists). ' +
          'Use the episode context. If the question is unrelated to the course, answer briefly and gently connect back. ' +
          SAFETY +
          `\nAnswer in the language the listener uses; if unclear, use ${LANG_NAME[course.prefs.language]}.`,
      },
      {
        role: 'user',
        content:
          `Course: ${course.title}\nEpisode: ${section?.title ?? ''}\nWhat was just said:\n${contextSnippet(lines, lineIndex)}`,
      },
      { role: 'assistant', content: 'Got it. What would you like to know?' },
      ...history.slice(-6),
      { role: 'user', content: question.slice(0, 600) },
    ],
    { temperature: 0.5, maxTokens: 500, signal },
  );
}

export async function clarify(
  course: Course,
  lines: DialogueLine[],
  lineIndex: number,
  signal?: AbortSignal,
): Promise<string> {
  const target = lines[lineIndex]?.text ?? '';
  return chat(
    [
      {
        role: 'system',
        content:
          'You re-explain a confusing moment from an educational podcast for a listener who did not get it. ' +
          'Use one concrete, everyday analogy and plain words. Under 110 words, spoken prose, no markdown. ' +
          SAFETY +
          `\nWrite in ${LANG_NAME[course.prefs.language]}.`,
      },
      {
        role: 'user',
        content:
          `Course: ${course.title}\nContext:\n${contextSnippet(lines, lineIndex, 6)}\n\nThe part they did not understand:\n"${target}"`,
      },
    ],
    { temperature: 0.6, maxTokens: 450, signal },
  );
}

export interface DeepDive {
  title: string;
  lines: DialogueLine[];
}

export async function deepDive(
  course: Course,
  sectionIndex: number,
  lines: DialogueLine[],
  lineIndex: number,
  signal?: AbortSignal,
): Promise<DeepDive> {
  const solo = course.prefs.format === 'solo';
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          (solo
            ? 'You write a short "deep dive" detour for a single-host educational podcast. The only speaker is Maya (speaker "A"). '
            : 'You write a short "deep dive" detour for a two-host educational podcast (Maya the expert, Theo the learner). ') +
          'Pick the most interesting thread from what was just discussed and go one level deeper: a mechanism, an edge case, a real example or a common misconception. ' +
          'Lines are read aloud by TTS: no markdown or emoji, each under 60 words. ' +
          SAFETY +
          '\nRespond with JSON only: {"title": string, "lines": [{"speaker": "A" | "B", "text": string}]} with 6-10 lines. ' +
          'The final line should hand back to the main episode. ' +
          `Write in ${LANG_NAME[course.prefs.language]}.`,
      },
      {
        role: 'user',
        content:
          `Course: ${course.title}\nEpisode: ${course.sections[sectionIndex]?.title}\nJust discussed:\n${contextSnippet(lines, lineIndex)}`,
      },
    ],
    { json: true, temperature: 0.8, maxTokens: 1800, timeoutMs: 60000, signal },
  );
  const p = parseJSON(raw);
  const out = sanitizeLines(Array.isArray(p?.lines) ? p.lines : [], solo);
  if (out.length < 3) throw new AIError('parse');
  return { title: String(p.title ?? '').slice(0, 80), lines: out };
}

export async function generateQuiz(
  course: Course,
  sectionIndex: number,
  signal?: AbortSignal,
): Promise<QuizQuestion[]> {
  const section = course.sections[sectionIndex];
  const transcript = (section.dialogue ?? [])
    .map((l) => l.text)
    .join('\n')
    .slice(0, 6000);
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          'You write a short comprehension quiz for one podcast episode. Test understanding of the key ideas, not trivia. ' +
          'Respond with JSON only: {"questions": [{"question": string, "options": [string, string, string, string], "correctIndex": 0-3, "explanation": string}]} ' +
          'with exactly 3 questions. Vary the position of the correct option. Explanation: one sentence. ' +
          `Write in ${LANG_NAME[course.prefs.language]}.`,
      },
      { role: 'user', content: `Episode: ${section.title}\nTranscript:\n${transcript}` },
    ],
    { json: true, temperature: 0.5, maxTokens: 1200, signal },
  );
  const p = parseJSON(raw);
  const qs = Array.isArray(p?.questions) ? p.questions : [];
  const out: QuizQuestion[] = qs
    .map((q: any) => {
      const options = Array.isArray(q?.options) ? q.options.slice(0, 4).map((o: any) => String(o)) : [];
      const idx = Number(q?.correctIndex);
      return {
        question: String(q?.question ?? ''),
        options,
        correctIndex: Number.isInteger(idx) && idx >= 0 && idx < options.length ? idx : 0,
        explanation: q?.explanation ? String(q.explanation) : undefined,
      };
    })
    .filter((q: QuizQuestion) => q.question && q.options.length >= 2);
  if (out.length === 0) throw new AIError('parse');
  return out.slice(0, 4);
}

// ---- Utils ----------------------------------------------------------------

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/** Rough spoken-duration estimate (seconds at 1x) for a line of text. */
export function estimateSeconds(text: string, lang: Lang): number {
  const len = text.length;
  const cps = lang === 'zh' || lang === 'ja' ? 4.6 : lang === 'ko' ? 6 : 14.5;
  return Math.max(1.5, len / cps + 0.4);
}

export function estimateMinutes(lines: DialogueLine[], lang: Lang): number {
  const sec = lines.reduce((a, l) => a + estimateSeconds(l.text, lang), 0);
  return Math.max(1, Math.round(sec / 60));
}
