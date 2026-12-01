import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon } from '../components/Icon';
import { Waveform } from '../components/Waveform';
import { HostAvatar } from '../components/HostAvatar';
import { StatusCard } from '../components/StatusCard';
import { fmtMinutes, useT, type TKey } from '../i18n';
import { uid, useApp } from '../store/AppContext';
import {
  AIError,
  estimateMinutes,
  generateDialogue,
  generateOutline,
  isAIError,
  suggestSection,
  type GeneratedOutline,
} from '../services/ai';
import { aiErrorText } from '../services/aiErrors';
import type { Course, CoursePrefs } from '../types';
import type { Nav } from '../navigation';

interface Props {
  topic: string;
  prefs: CoursePrefs;
  nav: Nav;
}

type Phase = 'outlining' | 'outline' | 'scripting' | 'error';

interface DraftSection {
  key: string;
  title: string;
  goal: string;
  durationMin: number;
}

const OUTLINE_STEPS: TKey[] = ['gen.step.analyze', 'gen.step.structure', 'gen.step.polish'];

export function GeneratingScreen({ topic, prefs, nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { addCourse, updateSection } = useApp();

  const [phase, setPhase] = useState<Phase>('outlining');
  const [error, setError] = useState<unknown>(null);
  const [errorStage, setErrorStage] = useState<'outline' | 'script'>('outline');
  const [meta, setMeta] = useState<Omit<GeneratedOutline, 'sections'> | null>(null);
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const courseRef = useRef<Course | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Cosmetic step ticker while waiting on the model.
  useEffect(() => {
    if (phase !== 'outlining' && phase !== 'scripting') return;
    setElapsed(0);
    setStepIdx(0);
    const start = Date.now();
    const id = setInterval(() => {
      const s = Math.floor((Date.now() - start) / 1000);
      setElapsed(s);
      setStepIdx(Math.min(OUTLINE_STEPS.length - 1, Math.floor(s / 4)));
    }, 500);
    return () => clearInterval(id);
  }, [phase]);

  const runOutline = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase('outlining');
    setError(null);
    try {
      const o = await generateOutline(topic, prefs, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setMeta({ title: o.title, summary: o.summary, category: o.category });
      setSections(o.sections.map((s) => ({ ...s, key: uid('s') })));
      setPhase('outline');
    } catch (e) {
      if (isAIError(e) && e.kind === 'aborted') return;
      setError(e);
      setErrorStage('outline');
      setPhase('error');
    }
  }, [topic, prefs]);

  useEffect(() => {
    runOutline();
  }, [runOutline]);

  const runScript = useCallback(async () => {
    if (!meta || sections.length === 0) return;
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    // Persist the course first so nothing is lost if generation fails.
    let course = courseRef.current;
    if (!course) {
      course = {
        id: uid('c'),
        topic,
        title: meta.title,
        summary: meta.summary,
        category: meta.category,
        prefs,
        sections: sections.map((s) => ({
          id: s.key,
          title: s.title.trim() || t('gen.untitled'),
          goal: s.goal,
          durationMin: s.durationMin,
          position: 0,
          completed: false,
        })),
        currentSection: 0,
        createdAt: new Date().toISOString(),
        favorite: false,
      };
      courseRef.current = course;
      addCourse(course);
    }

    setPhase('scripting');
    setError(null);
    try {
      const lines = await generateDialogue(course, 0, ctrl.signal);
      if (ctrl.signal.aborted) return;
      updateSection(course.id, 0, { dialogue: lines, durationMin: estimateMinutes(lines, prefs.language) });
      nav.replace({ name: 'player', courseId: course.id, autoplay: true });
    } catch (e) {
      if (isAIError(e) && e.kind === 'aborted') return;
      setError(e);
      setErrorStage('script');
      setPhase('error');
    }
  }, [meta, sections, topic, prefs, addCourse, updateSection, nav, t]);

  const move = (i: number, dir: -1 | 1) => {
    setSections((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  const remove = (key: string) => setSections((prev) => (prev.length > 1 ? prev.filter((s) => s.key !== key) : prev));

  const addSection = async () => {
    if (adding || sections.length >= 10) return;
    setAdding(true);
    try {
      const s = await suggestSection(topic, prefs, sections.map((x) => x.title));
      setSections((prev) => [...prev, { ...s, key: uid('s') }]);
    } catch {
      setSections((prev) => [...prev, { key: uid('s'), title: '', goal: '', durationMin: 5 }]);
    } finally {
      setAdding(false);
    }
  };

  const total = sections.reduce((a, s) => a + s.durationMin, 0);
  const refused = isAIError(error) && (error as AIError).kind === 'refused';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={nav.back} accessibilityLabel={t('common.close')}>
          <Icon name="close" size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={[type.label, styles.headerTitle]}>
          {phase === 'outline' ? t('gen.reviewOutline') : t('gen.header')}
        </Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 140 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[type.title, styles.topic]}>{meta?.title ?? topic}</Text>
        {meta?.summary ? <Text style={[type.body, styles.summary]}>{meta.summary}</Text> : null}

        {(phase === 'outlining' || phase === 'scripting') && (
          <View style={styles.waitCard}>
            <View style={styles.hostPair}>
              <HostAvatar variant="A" size={52} />
              <Waveform active color={colors.primary} height={28} />
              {prefs.format !== 'solo' && <HostAvatar variant="B" size={52} />}
            </View>
            <Text style={styles.waitTitle}>
              {phase === 'outlining' ? t(OUTLINE_STEPS[stepIdx]) : prefs.format === 'solo' ? t('gen.scriptingSolo') : t('gen.scripting')}
            </Text>
            <Text style={styles.waitSub}>
              {phase === 'outlining' ? t('gen.outlineWait') : t('gen.scriptWait')}
            </Text>
            <View style={styles.elapsedRow}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.elapsed}>{t('gen.elapsed', { n: elapsed })}</Text>
            </View>
          </View>
        )}

        {phase === 'error' && (
          <StatusCard
            kind="error"
            style={{ marginTop: space.xxl }}
            title={refused ? t('gen.refusedTitle') : t('gen.failedTitle')}
            body={aiErrorText(t, error)}
            actionLabel={refused ? t('gen.changeTopic') : t('common.retry')}
            onAction={() => {
              if (refused) nav.replace({ name: 'customize', topic });
              else if (errorStage === 'outline') runOutline();
              else runScript();
            }}
            secondaryLabel={errorStage === 'script' && courseRef.current ? t('gen.openAnyway') : undefined}
            onSecondary={() => courseRef.current && nav.replace({ name: 'player', courseId: courseRef.current.id })}
          />
        )}

        {phase === 'outline' && (
          <View style={styles.section}>
            <View style={styles.outlineHeader}>
              <Text style={[type.headline, styles.sectionTitle]}>{t('gen.outline')}</Text>
              <Text style={styles.outlineMeta}>
                {t('course.sectionsCount', { n: sections.length })} · {fmtMinutes(t, total)}
              </Text>
            </View>
            <Text style={styles.outlineHint}>{t('gen.outlineHint')}</Text>

            <View style={styles.outlineList}>
              {sections.map((s, i) => (
                <View key={s.key} style={[styles.outlineItem, shadow.card]}>
                  <View style={styles.outlineNum}>
                    <Text style={[type.sectionNum, styles.outlineNumText]}>{i + 1}</Text>
                  </View>
                  <View style={styles.outlineContent}>
                    {editingKey === s.key ? (
                      <TextInput
                        style={styles.titleInput}
                        value={s.title}
                        autoFocus
                        maxLength={80}
                        onChangeText={(v) =>
                          setSections((prev) => prev.map((x) => (x.key === s.key ? { ...x, title: v } : x)))
                        }
                        onBlur={() => setEditingKey(null)}
                        onSubmitEditing={() => setEditingKey(null)}
                        placeholder={t('gen.sectionTitlePlaceholder')}
                        placeholderTextColor={colors.faint}
                      />
                    ) : (
                      <TouchableOpacity onPress={() => setEditingKey(s.key)} accessibilityHint={t('gen.tapToEdit')}>
                        <Text style={[type.labelLg, styles.outlineTitle]}>
                          {s.title || t('gen.sectionTitlePlaceholder')}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {s.goal ? <Text style={[type.bodySm, styles.outlineGoal]}>{s.goal}</Text> : null}
                    <View style={styles.itemActions}>
                      <Text style={styles.duration}>{fmtMinutes(t, s.durationMin)}</Text>
                      <View style={{ flex: 1 }} />
                      <IconBtn name="arrowUp" disabled={i === 0} onPress={() => move(i, -1)} label={t('gen.moveUp')} />
                      <IconBtn
                        name="arrowDown"
                        disabled={i === sections.length - 1}
                        onPress={() => move(i, 1)}
                        label={t('gen.moveDown')}
                      />
                      <IconBtn name="edit" onPress={() => setEditingKey(s.key)} label={t('common.edit')} />
                      <IconBtn
                        name="trash"
                        disabled={sections.length <= 1}
                        onPress={() => remove(s.key)}
                        label={t('common.delete')}
                      />
                    </View>
                  </View>
                </View>
              ))}

              {sections.length < 10 && (
                <TouchableOpacity style={styles.outlineAddCard} onPress={addSection} activeOpacity={0.85} disabled={adding}>
                  {adding ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Icon name="plus" size={16} color={colors.primary} />
                  )}
                  <Text style={[type.label, styles.outlineAddText]}>
                    {adding ? t('gen.adding') : t('gen.addSection')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity style={styles.regenerateBtn} onPress={runOutline} activeOpacity={0.85}>
              <Icon name="refresh" size={16} color={colors.ink} />
              <Text style={styles.regenerateText}>{t('gen.regenerate')}</Text>
            </TouchableOpacity>

            <View style={styles.aiNotice}>
              <Icon name="info" size={14} color={colors.muted} />
              <Text style={styles.aiNoticeText}>{t('gen.aiNotice')}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {phase === 'outline' && (
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + space.lg }]}>
          <TouchableOpacity style={styles.startBtn} onPress={runScript} activeOpacity={0.85}>
            <Icon name="play" size={18} color="#FFFFFF" />
            <Text style={styles.startBtnText}>{t('gen.start')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function IconBtn({
  name,
  onPress,
  disabled,
  label,
}: {
  name: 'arrowUp' | 'arrowDown' | 'edit' | 'trash';
  onPress: () => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <TouchableOpacity
      style={[styles.iconBtn, disabled && { opacity: 0.3 }]}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
      accessibilityLabel={label}
    >
      <Icon name={name} size={16} color={name === 'trash' ? colors.pink : colors.inkSoft} />
    </TouchableOpacity>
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
  headerPlaceholder: { width: 44 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: space.edge },
  topic: { marginTop: space.xl, color: colors.ink },
  summary: { marginTop: space.sm, color: colors.inkSoft },

  waitCard: {
    marginTop: space.xxl,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: space.xxl,
    alignItems: 'center',
    gap: space.md,
    ...shadow.card,
  },
  hostPair: { flexDirection: 'row', alignItems: 'center', gap: space.lg, marginBottom: space.sm },
  waitTitle: { ...type.headline, color: colors.ink, textAlign: 'center' },
  waitSub: { ...type.bodySm, color: colors.muted, textAlign: 'center' },
  elapsedRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm },
  elapsed: { ...type.micro, color: colors.muted },

  section: { marginTop: space.xxl },
  outlineHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  sectionTitle: { color: colors.ink },
  outlineMeta: { ...type.micro, color: colors.muted },
  outlineHint: { ...type.bodySm, color: colors.muted, marginTop: space.xs, marginBottom: space.lg },
  outlineList: { gap: space.md },
  outlineItem: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
  },
  outlineNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.hostASoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineNumText: { color: colors.primary },
  outlineContent: { flex: 1, gap: 4 },
  outlineTitle: { color: colors.ink },
  titleInput: {
    ...type.labelLg,
    color: colors.ink,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.primary,
    paddingVertical: 4,
  },
  outlineGoal: { color: colors.muted },
  itemActions: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.xs },
  duration: { ...type.micro, color: colors.muted },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  outlineAddCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },
  outlineAddText: { color: colors.primary },
  regenerateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    marginTop: space.lg,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  regenerateText: { ...type.label, color: colors.ink },
  aiNotice: { flexDirection: 'row', gap: space.sm, marginTop: space.xl, alignItems: 'flex-start' },
  aiNoticeText: { ...type.micro, color: colors.muted, flex: 1 },

  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.edge,
    paddingTop: space.md,
    backgroundColor: colors.bg,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    ...shadow.glow,
  },
  startBtnText: { ...type.labelLg, color: '#FFFFFF' },
});
