// Core domain types for Cadence.

export type Lang = 'zh' | 'en' | 'ja' | 'ko' | 'es';
export const LANGS: Lang[] = ['zh', 'en', 'ja', 'ko', 'es'];

export type Speaker = 'A' | 'B';

export interface DialogueLine {
  speaker: Speaker;
  text: string;
  /** Marks a dense / tricky point — shows a badge and powers "Didn't get it". */
  complex?: boolean;
  /** Set on lines inserted by a deep-dive branch. */
  branch?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export type GoalId = 'quick' | 'solid' | 'exam' | 'solve';
export type LevelId = 'zero' | 'aware' | 'practice' | 'senior';
export type ContextId = 'commute' | 'sleep' | 'pocket' | 'focus';
export type LengthId = 'short' | 'medium' | 'long';
export type StyleId = 'casual' | 'polished' | 'dry';
/** duo = Maya + Theo conversation; solo = Maya alone. */
export type FormatId = 'duo' | 'solo';

export interface CoursePrefs {
  goal?: GoalId;
  level?: LevelId;
  context?: ContextId;
  length: LengthId;
  style: StyleId;
  /** Missing on courses created before this option existed → treated as 'duo'. */
  format?: FormatId;
  language: Lang;
  extra?: string;
}

export interface Section {
  id: string;
  title: string;
  goal: string;
  durationMin: number;
  dialogue?: DialogueLine[];
  /** Index of the line to resume from. */
  position: number;
  completed: boolean;
  quiz?: QuizQuestion[];
  /** Best quiz score (0..1). */
  quizScore?: number;
}

export interface Course {
  id: string;
  topic: string;
  title: string;
  summary: string;
  category: string;
  prefs: CoursePrefs;
  sections: Section[];
  currentSection: number;
  createdAt: string;
  lastPlayedAt?: string;
  favorite: boolean;
  isSample?: boolean;
}

export type NoteColor = 'yellow' | 'pink' | 'blue' | 'green';

export interface Note {
  id: string;
  courseId: string;
  courseTitle: string;
  sectionIndex: number;
  lineIndex: number;
  /** The transcript line the note was taken on (for context). */
  quote?: string;
  text: string;
  color: NoteColor;
  createdAt: string;
}

export interface Bookmark {
  id: string;
  courseId: string;
  courseTitle: string;
  sectionIndex: number;
  lineIndex: number;
  label: string;
  createdAt: string;
}

export interface Settings {
  /** 'system' follows the device language. */
  uiLanguage: Lang | 'system';
  defaultSpeed: number;
  subtitles: boolean;
  dailyGoalMin: number;
  autoplayNext: boolean;
  haptics: boolean;
}

export interface Profile {
  name: string;
  createdAt: string;
}

export interface PersistedState {
  version: number;
  onboarded: boolean;
  acceptedTermsAt?: string;
  profile: Profile;
  settings: Settings;
  courses: Course[];
  notes: Note[];
  bookmarks: Bookmark[];
  searchHistory: string[];
  /** Seconds listened per local day, keyed YYYY-MM-DD. */
  listening: Record<string, number>;
}

/** Derived per-course progress 0..1. */
export function courseProgress(c: Course): number {
  if (c.sections.length === 0) return 0;
  let sum = 0;
  for (const s of c.sections) {
    if (s.completed) sum += 1;
    else if (s.dialogue && s.dialogue.length > 0) sum += Math.min(1, s.position / s.dialogue.length);
  }
  return sum / c.sections.length;
}

export function courseCompleted(c: Course): boolean {
  return c.sections.length > 0 && c.sections.every((s) => s.completed);
}

export function courseDownloaded(c: Course): boolean {
  return c.sections.length > 0 && c.sections.every((s) => (s.dialogue?.length ?? 0) > 0);
}

export function isSolo(c: Course): boolean {
  return c.prefs.format === 'solo';
}

export function courseDurationMin(c: Course): number {
  return c.sections.reduce((a, s) => a + s.durationMin, 0);
}
