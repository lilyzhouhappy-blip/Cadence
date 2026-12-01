import type { CoursePrefs } from './types';

export type TabKey = 'home' | 'library' | 'profile';

export type Route =
  | { name: 'customize'; topic?: string }
  | { name: 'generating'; topic: string; prefs: CoursePrefs }
  | { name: 'player'; courseId: string; sectionIndex?: number; lineIndex?: number; autoplay?: boolean; ts?: number }
  | { name: 'outline'; courseId: string }
  | { name: 'notes'; courseId?: string }
  | { name: 'legal'; doc: 'privacy' | 'terms' | 'ai' };

export interface Nav {
  push: (route: Route) => void;
  /** Replace the top overlay. */
  replace: (route: Route) => void;
  back: () => void;
  /** Open the player at a position, reusing an already-open player for that course. */
  openPlayer: (courseId: string, sectionIndex?: number, lineIndex?: number) => void;
  /** Close all overlays and switch to a tab. */
  goTab: (tab: TabKey) => void;
}
