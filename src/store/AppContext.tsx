import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState as RNAppState } from 'react-native';
import type {
  Bookmark,
  Course,
  Note,
  PersistedState,
  Section,
  Settings,
} from '../types';
import { buildSampleCourse } from '../data/sample';
import { deviceLang, I18nProvider, resolveLang } from '../i18n';
import { clearState, loadState, saveState, SCHEMA_VERSION } from './storage';

export const DEFAULT_SETTINGS: Settings = {
  uiLanguage: 'system',
  defaultSpeed: 1,
  subtitles: false,
  dailyGoalMin: 15,
  autoplayNext: true,
  haptics: true,
};

function initialState(): PersistedState {
  return {
    version: SCHEMA_VERSION,
    onboarded: false,
    profile: { name: '', createdAt: new Date().toISOString() },
    settings: DEFAULT_SETTINGS,
    courses: [buildSampleCourse(deviceLang())],
    notes: [],
    bookmarks: [],
    searchHistory: [],
    listening: {},
  };
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Consecutive days (ending today, or yesterday if nothing yet today) with ≥1 min listened. */
export function computeStreak(listening: Record<string, number>): number {
  const d = new Date();
  if ((listening[dayKey(d)] ?? 0) < 60) d.setDate(d.getDate() - 1);
  let streak = 0;
  while ((listening[dayKey(d)] ?? 0) >= 60) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function lastNDays(listening: Record<string, number>, n: number): { key: string; date: Date; seconds: number }[] {
  const out: { key: string; date: Date; seconds: number }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dayKey(d);
    out.push({ key, date: d, seconds: listening[key] ?? 0 });
  }
  return out;
}

interface Store extends PersistedState {
  hydrated: boolean;

  completeOnboarding: () => void;
  setProfileName: (name: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;

  addCourse: (course: Course) => void;
  updateCourse: (id: string, updater: (c: Course) => Course) => void;
  updateSection: (courseId: string, index: number, patch: Partial<Section>) => void;
  deleteCourse: (id: string) => void;
  toggleFavorite: (id: string) => void;
  getCourse: (id: string) => Course | undefined;

  addNote: (note: Omit<Note, 'id' | 'createdAt'>) => void;
  updateNote: (id: string, patch: Partial<Pick<Note, 'text' | 'color'>>) => void;
  deleteNote: (id: string) => void;

  addBookmark: (b: Omit<Bookmark, 'id' | 'createdAt'>) => void;
  deleteBookmark: (id: string) => void;

  addSearch: (q: string) => void;
  clearSearch: () => void;

  addListening: (seconds: number) => void;
  resetAll: () => Promise<void>;

  // Derived
  streak: number;
  todaySeconds: number;
  totalSeconds: number;
}

const Ctx = createContext<Store | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // ---- Hydrate once ---------------------------------------------------
  useEffect(() => {
    let alive = true;
    loadState().then((saved) => {
      if (!alive) return;
      if (saved) {
        setState({
          ...initialState(),
          ...saved,
          settings: { ...DEFAULT_SETTINGS, ...saved.settings },
        });
      }
      setHydrated(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // ---- Persist (debounced) and flush when backgrounded ----------------
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveState(state), 500);
  }, [state, hydrated]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s !== 'active' && hydrated) {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveState(stateRef.current);
      }
    });
    return () => sub.remove();
  }, [hydrated]);

  // ---- Actions --------------------------------------------------------
  const completeOnboarding = useCallback(() => {
    setState((s) => ({ ...s, onboarded: true, acceptedTermsAt: new Date().toISOString() }));
  }, []);

  const setProfileName = useCallback((name: string) => {
    setState((s) => ({ ...s, profile: { ...s.profile, name: name.trim().slice(0, 40) } }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const addCourse = useCallback((course: Course) => {
    setState((s) => ({ ...s, courses: [course, ...s.courses.filter((c) => c.id !== course.id)] }));
  }, []);

  const updateCourse = useCallback((id: string, updater: (c: Course) => Course) => {
    setState((s) => ({ ...s, courses: s.courses.map((c) => (c.id === id ? updater(c) : c)) }));
  }, []);

  const updateSection = useCallback((courseId: string, index: number, patch: Partial<Section>) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) =>
        c.id === courseId
          ? { ...c, sections: c.sections.map((sec, i) => (i === index ? { ...sec, ...patch } : sec)) }
          : c,
      ),
    }));
  }, []);

  const deleteCourse = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      courses: s.courses.filter((c) => c.id !== id),
      notes: s.notes.filter((n) => n.courseId !== id),
      bookmarks: s.bookmarks.filter((b) => b.courseId !== id),
    }));
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c)),
    }));
  }, []);

  const getCourse = useCallback((id: string) => stateRef.current.courses.find((c) => c.id === id), []);

  const addNote = useCallback((note: Omit<Note, 'id' | 'createdAt'>) => {
    const n: Note = { ...note, id: uid('n'), createdAt: new Date().toISOString() };
    setState((s) => ({ ...s, notes: [n, ...s.notes] }));
  }, []);

  const updateNote = useCallback((id: string, patch: Partial<Pick<Note, 'text' | 'color'>>) => {
    setState((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  }, []);

  const deleteNote = useCallback((id: string) => {
    setState((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));
  }, []);

  const addBookmark = useCallback((b: Omit<Bookmark, 'id' | 'createdAt'>) => {
    const item: Bookmark = { ...b, id: uid('b'), createdAt: new Date().toISOString() };
    setState((s) => ({ ...s, bookmarks: [item, ...s.bookmarks] }));
  }, []);

  const deleteBookmark = useCallback((id: string) => {
    setState((s) => ({ ...s, bookmarks: s.bookmarks.filter((b) => b.id !== id) }));
  }, []);

  const addSearch = useCallback((q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setState((s) => ({
      ...s,
      searchHistory: [trimmed, ...s.searchHistory.filter((h) => h !== trimmed)].slice(0, 8),
    }));
  }, []);

  const clearSearch = useCallback(() => setState((s) => ({ ...s, searchHistory: [] })), []);

  const addListening = useCallback((seconds: number) => {
    if (!(seconds > 0) || seconds > 600) return; // ignore bogus spans
    const key = dayKey();
    setState((s) => ({ ...s, listening: { ...s.listening, [key]: (s.listening[key] ?? 0) + seconds } }));
  }, []);

  const resetAll = useCallback(async () => {
    await clearState();
    setState({ ...initialState(), onboarded: true, acceptedTermsAt: new Date().toISOString() });
  }, []);

  // ---- Derived --------------------------------------------------------
  const streak = useMemo(() => computeStreak(state.listening), [state.listening]);
  const todaySeconds = state.listening[dayKey()] ?? 0;
  const totalSeconds = useMemo(
    () => Object.values(state.listening).reduce((a, b) => a + b, 0),
    [state.listening],
  );

  const value: Store = {
    ...state,
    hydrated,
    completeOnboarding,
    setProfileName,
    updateSettings,
    addCourse,
    updateCourse,
    updateSection,
    deleteCourse,
    toggleFavorite,
    getCourse,
    addNote,
    updateNote,
    deleteNote,
    addBookmark,
    deleteBookmark,
    addSearch,
    clearSearch,
    addListening,
    resetAll,
    streak,
    todaySeconds,
    totalSeconds,
  };

  const lang = resolveLang(state.settings.uiLanguage);

  return (
    <Ctx.Provider value={value}>
      <I18nProvider lang={lang}>{children}</I18nProvider>
    </Ctx.Provider>
  );
}

export function useApp(): Store {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
