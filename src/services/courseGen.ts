// De-duplicated, fire-and-forget generation of section scripts, shared by the
// player (on demand + prefetch) and the outline screen ("download all").

import type { Course, DialogueLine, Section } from '../types';
import { estimateMinutes, generateDialogue } from './ai';

const inflight = new Map<string, Promise<DialogueLine[]>>();

type UpdateSection = (courseId: string, index: number, patch: Partial<Section>) => void;

export function isGenerating(courseId: string, index: number): boolean {
  return inflight.has(`${courseId}:${index}`);
}

export function ensureDialogue(course: Course, index: number, updateSection: UpdateSection): Promise<DialogueLine[]> {
  const existing = course.sections[index]?.dialogue;
  if (existing && existing.length > 0) return Promise.resolve(existing);
  const key = `${course.id}:${index}`;
  const running = inflight.get(key);
  if (running) return running;
  const p = generateDialogue(course, index)
    .then((lines) => {
      updateSection(course.id, index, {
        dialogue: lines,
        position: 0,
        durationMin: estimateMinutes(lines, course.prefs.language),
      });
      return lines;
    })
    .finally(() => {
      inflight.delete(key);
    });
  inflight.set(key, p);
  return p;
}
