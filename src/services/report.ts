import { Linking } from 'react-native';
import { API_URL, SUPPORT_EMAIL } from '../config/env';

export type ReportReason = 'inaccurate' | 'offensive' | 'dangerous' | 'other';

export interface ContentReport {
  reason: ReportReason;
  courseTitle: string;
  topic: string;
  sectionTitle: string;
  excerpt: string;
  comment?: string;
}

/**
 * Sends an AI-content report to the backend. Falls back to opening the user's
 * mail app when no backend is configured or the request fails.
 */
export async function submitReport(r: ContentReport): Promise<'sent' | 'mail'> {
  if (API_URL) {
    try {
      const res = await fetch(`${API_URL}/v1/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client': 'cadence-app' },
        body: JSON.stringify({ ...r, excerpt: r.excerpt.slice(0, 1000), comment: r.comment?.slice(0, 1000) }),
      });
      if (res.ok) return 'sent';
    } catch {
      // fall back to mail
    }
  }
  const subject = encodeURIComponent(`[Cadence] Content report: ${r.reason}`);
  const body = encodeURIComponent(
    `Course: ${r.courseTitle}\nTopic: ${r.topic}\nSection: ${r.sectionTitle}\n\nExcerpt:\n${r.excerpt.slice(0, 800)}\n\nComment:\n${r.comment ?? ''}`,
  );
  await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`).catch(() => {});
  return 'mail';
}
