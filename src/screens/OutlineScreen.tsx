import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon } from '../components/Icon';
import { StatusCard } from '../components/StatusCard';
import { useApp } from '../store/AppContext';
import { fmtDate, fmtMinutes, LANG_NATIVE, useT } from '../i18n';
import { ensureDialogue, isGenerating } from '../services/courseGen';
import { aiErrorText } from '../services/aiErrors';
import { courseDownloaded, courseDurationMin, courseProgress } from '../types';
import type { Nav } from '../navigation';

interface Props {
  courseId: string;
  nav: Nav;
}

export function OutlineScreen({ courseId, nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t, locale } = useT();
  const { courses, updateSection, toggleFavorite, getCourse } = useApp();
  const course = courses.find((c) => c.id === courseId);
  const [downloading, setDownloading] = useState(false);
  const [dlError, setDlError] = useState<unknown>(null);
  const [, force] = useState(0);

  if (!course) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center' }]}>
        <StatusCard kind="error" title={t('player.notFound')} actionLabel={t('common.back')} onAction={nav.back} />
      </View>
    );
  }

  const downloaded = courseDownloaded(course);
  const progress = courseProgress(course);

  const downloadAll = async () => {
    setDownloading(true);
    setDlError(null);
    try {
      for (let i = 0; i < course.sections.length; i++) {
        const latest = getCourse(courseId);
        if (!latest) break;
        if (latest.sections[i]?.dialogue?.length) continue;
        force((n) => n + 1);
        await ensureDialogue(latest, i, updateSection);
      }
    } catch (e) {
      setDlError(e);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={nav.back} accessibilityLabel={t('common.back')}>
          <Icon name="chevronLeft" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={[type.label, styles.headerTitle]}>{t('outline.title')}</Text>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => toggleFavorite(course.id)}
          accessibilityLabel={course.favorite ? t('library.unfavorite') : t('library.favorite')}
        >
          <Icon name={course.favorite ? 'starFill' : 'star'} size={20} color={course.favorite ? colors.primary : colors.ink} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]} showsVerticalScrollIndicator={false}>
        <Text style={[type.title, styles.courseTitle]}>{course.title}</Text>
        {course.summary ? <Text style={[type.body, styles.summary]}>{course.summary}</Text> : null}
        <Text style={[type.micro, styles.courseMeta]}>
          {t('course.sectionsCount', { n: course.sections.length })} · {fmtMinutes(t, courseDurationMin(course))} ·{' '}
          {LANG_NATIVE[course.prefs.language]} · {fmtDate(locale, course.createdAt)}
        </Text>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>

        {/* Offline download */}
        <View style={styles.dlCard}>
          <Icon name="download" size={18} color={downloaded ? '#3E8A2E' : colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.dlTitle}>{downloaded ? t('outline.downloaded') : t('outline.download')}</Text>
            <Text style={styles.dlSub}>
              {dlError ? aiErrorText(t, dlError) : downloaded ? t('outline.downloadedSub') : t('outline.downloadSub')}
            </Text>
          </View>
          {!downloaded &&
            (downloading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <TouchableOpacity style={styles.dlBtn} onPress={downloadAll}>
                <Text style={styles.dlBtnText}>{dlError ? t('common.retry') : t('outline.downloadBtn')}</Text>
              </TouchableOpacity>
            ))}
        </View>

        {course.sections.map((s, i) => {
          const isCurrent = i === course.currentSection;
          const ready = (s.dialogue?.length ?? 0) > 0;
          const generating = isGenerating(course.id, i);
          const sp = s.completed ? 1 : ready ? Math.min(1, s.position / (s.dialogue?.length || 1)) : 0;
          return (
            <TouchableOpacity
              key={s.id}
              style={styles.sectionItem}
              onPress={() => nav.openPlayer(course.id, i, s.completed ? 0 : s.position)}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <View style={styles.sectionLeft}>
                <View style={[styles.sectionNum, s.completed && styles.sectionNumDone, isCurrent && !s.completed && styles.sectionNumCurrent]}>
                  {s.completed ? (
                    <Icon name="check" size={16} color="#FFFFFF" />
                  ) : (
                    <Text style={[type.sectionNum, { color: isCurrent ? '#FFFFFF' : colors.primary }]}>{i + 1}</Text>
                  )}
                </View>
                {i < course.sections.length - 1 && <View style={styles.sectionLine} />}
              </View>
              <View style={styles.sectionContent}>
                <View style={styles.sectionHeader}>
                  <Text style={[type.labelLg, styles.sectionTitle]}>{s.title}</Text>
                  {isCurrent && (
                    <View style={styles.activeBadge}>
                      <Text style={[type.micro, styles.activeBadgeText]}>{t('outline.current')}</Text>
                    </View>
                  )}
                </View>
                {s.goal ? <Text style={[type.bodySm, styles.sectionGoal]}>{s.goal}</Text> : null}
                <View style={styles.sectionProgressTrack}>
                  <View style={[styles.sectionProgressFill, { width: `${sp * 100}%` }]} />
                </View>
                <View style={styles.sectionFooter}>
                  <Text style={[type.micro, styles.muted]}>{fmtMinutes(t, s.durationMin)}</Text>
                  <View style={styles.badge}>
                    {generating ? (
                      <>
                        <ActivityIndicator size="small" color={colors.muted} />
                        <Text style={[type.micro, styles.muted]}>{t('outline.generating')}</Text>
                      </>
                    ) : ready ? (
                      <>
                        <Icon name="check" size={12} color="#3E8A2E" />
                        <Text style={[type.micro, { color: '#3E8A2E' }]}>{t('outline.ready')}</Text>
                      </>
                    ) : (
                      <Text style={[type.micro, styles.muted]}>{t('outline.notReady')}</Text>
                    )}
                  </View>
                  {s.quizScore !== undefined && (
                    <Text style={[type.micro, styles.muted]}>{t('outline.quiz', { n: Math.round(s.quizScore * 100) })}</Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.edge,
    paddingTop: space.md,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  headerTitle: { color: colors.muted },
  content: { paddingHorizontal: space.edge },
  courseTitle: { color: colors.ink, marginTop: space.xl },
  summary: { color: colors.inkSoft, marginTop: space.sm },
  courseMeta: { color: colors.muted, marginTop: space.md },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: colors.line, marginTop: space.md, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary },
  dlCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    marginTop: space.xl,
    marginBottom: space.xl,
    ...shadow.card,
  },
  dlTitle: { ...type.labelLg, color: colors.ink },
  dlSub: { ...type.micro, color: colors.muted, marginTop: 2 },
  dlBtn: { backgroundColor: colors.primary, borderRadius: radii.pill, paddingHorizontal: space.lg, paddingVertical: space.sm },
  dlBtnText: { ...type.label, color: '#FFFFFF' },
  sectionItem: { flexDirection: 'row', gap: space.lg },
  sectionLeft: { alignItems: 'center', width: 36 },
  sectionNum: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.hostASoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumDone: { backgroundColor: '#5BBF3D' },
  sectionNumCurrent: { backgroundColor: colors.primary },
  sectionLine: { width: 2, flex: 1, backgroundColor: colors.line, marginVertical: 4 },
  sectionContent: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    marginBottom: space.lg,
    gap: space.xs,
    ...shadow.card,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  sectionTitle: { color: colors.ink, flex: 1 },
  activeBadge: { backgroundColor: colors.hostASoft, borderRadius: radii.pill, paddingHorizontal: space.sm, paddingVertical: 2 },
  activeBadgeText: { color: colors.primary },
  sectionGoal: { color: colors.muted },
  sectionProgressTrack: { height: 4, borderRadius: 2, backgroundColor: colors.line, marginTop: space.sm, overflow: 'hidden' },
  sectionProgressFill: { height: '100%', backgroundColor: colors.primary },
  sectionFooter: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xs },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  muted: { color: colors.muted },
});
