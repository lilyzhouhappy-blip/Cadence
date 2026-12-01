import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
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
import { HostAvatar } from '../components/HostAvatar';
import { LANG_NATIVE, useT, type TKey } from '../i18n';
import {
  LANGS,
  type ContextId,
  type FormatId,
  type CoursePrefs,
  type GoalId,
  type Lang,
  type LengthId,
  type LevelId,
  type StyleId,
} from '../types';
import type { Nav } from '../navigation';

interface Props {
  topic?: string;
  nav: Nav;
}

type Step = 0 | 1 | 2 | 3 | 4 | 5;
const LAST_STEP: Step = 5;

const STEP_KEYS: { title: TKey; hint: TKey }[] = [
  { title: 'cust.s1.title', hint: 'cust.s1.hint' },
  { title: 'cust.s2.title', hint: 'cust.s2.hint' },
  { title: 'cust.s3.title', hint: 'cust.s3.hint' },
  { title: 'cust.s4.title', hint: 'cust.s4.hint' },
  { title: 'cust.s5.title', hint: 'cust.s5.hint' },
  { title: 'cust.s6.title', hint: 'cust.s6.hint' },
];

const GOALS: GoalId[] = ['quick', 'solid', 'exam', 'solve'];
const LEVELS: LevelId[] = ['zero', 'aware', 'practice', 'senior'];
const CONTEXTS: ContextId[] = ['commute', 'sleep', 'pocket', 'focus'];
const LENGTHS: LengthId[] = ['short', 'medium', 'long'];
const STYLES: StyleId[] = ['casual', 'polished', 'dry'];
const FORMATS: FormatId[] = ['duo', 'solo'];

export function CustomizeScreen({ topic, nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t, lang: uiLang } = useT();
  const [step, setStep] = useState<Step>(0);

  const [topicText, setTopicText] = useState(topic ?? '');
  const [extra, setExtra] = useState('');
  const [goal, setGoal] = useState<GoalId | undefined>();
  const [level, setLevel] = useState<LevelId | undefined>();
  const [context, setContext] = useState<ContextId | undefined>();
  const [length, setLength] = useState<LengthId>('medium');
  const [style, setStyle] = useState<StyleId>('casual');
  const [format, setFormat] = useState<FormatId>('duo');
  const [lang, setLang] = useState<Lang>(uiLang);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    fadeAnim.setValue(0);
    Animated.timing(fadeAnim, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [fadeAnim, step]);

  const topicOk = topicText.trim().length >= 2;

  const canNext = () => {
    if (step === 0) return topicOk;
    if (step === 1) return !!goal;
    if (step === 2) return !!level;
    if (step === 3) return !!context;
    return true;
  };

  const build = () => {
    const prefs: CoursePrefs = {
      goal,
      level,
      context,
      length,
      style,
      format,
      language: lang,
      extra: extra.trim() || undefined,
    };
    nav.replace({ name: 'generating', topic: topicText.trim(), prefs });
  };

  const next = () => {
    if (!canNext()) return;
    if (step === LAST_STEP) {
      build();
      return;
    }
    setStep((step + 1) as Step);
  };

  const back = () => {
    if (step === 0) {
      nav.back();
      return;
    }
    setStep((step - 1) as Step);
  };

  const current = STEP_KEYS[step];

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <View style={styles.stepBody}>
            <View style={styles.inputCard}>
              <TextInput
                style={styles.topicInput}
                placeholder={t('cust.topicPlaceholder')}
                placeholderTextColor={colors.faint}
                value={topicText}
                onChangeText={setTopicText}
                multiline
                textAlignVertical="top"
                maxLength={300}
                autoFocus={!topic}
                accessibilityLabel={t('cust.s1.title')}
              />
              {topicText.length > 0 && <Text style={styles.charCount}>{topicText.length} / 300</Text>}
            </View>

            <Text style={styles.fieldLabel}>{t('cust.format')}</Text>
            <View style={styles.formatRow}>
              {FORMATS.map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[styles.formatCard, format === f && styles.segmentActive]}
                  onPress={() => setFormat(f)}
                  activeOpacity={0.85}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: format === f }}
                >
                  <View style={styles.formatAvatars}>
                    <HostAvatar variant="A" size={28} />
                    {f === 'duo' ? <HostAvatar variant="B" size={28} /> : null}
                  </View>
                  <Text style={[styles.formatLabel, format === f && styles.segmentLabelActive]}>
                    {t(`cust.format.${f}` as TKey)}
                  </Text>
                  <Text style={styles.segmentSub}>{t(`cust.format.${f}.desc` as TKey)}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.extraCard}>
              <Text style={styles.extraLabel}>{t('cust.extraLabel')}</Text>
              <TextInput
                style={styles.extraInput}
                placeholder={t('cust.extraPlaceholder')}
                placeholderTextColor={colors.faint}
                value={extra}
                onChangeText={setExtra}
                multiline
                textAlignVertical="top"
                maxLength={400}
              />
            </View>

            <TouchableOpacity
              style={[styles.quickBtn, !topicOk && { opacity: 0.4 }]}
              disabled={!topicOk}
              onPress={build}
              activeOpacity={0.85}
            >
              <Icon name="sparkle" size={16} color={colors.primary} />
              <Text style={styles.quickBtnText}>{t('cust.quick')}</Text>
            </TouchableOpacity>
          </View>
        );
      case 1:
        return (
          <View style={styles.grid}>
            {GOALS.map((g) => (
              <OptionCard
                key={g}
                selected={goal === g}
                title={t(`cust.goal.${g}` as TKey)}
                desc={t(`cust.goal.${g}.desc` as TKey)}
                onPress={() => setGoal(g)}
              />
            ))}
          </View>
        );
      case 2:
        return (
          <View style={styles.grid}>
            {LEVELS.map((l) => (
              <OptionCard
                key={l}
                selected={level === l}
                title={t(`cust.level.${l}` as TKey)}
                desc={t(`cust.level.${l}.desc` as TKey)}
                onPress={() => setLevel(l)}
              />
            ))}
          </View>
        );
      case 3:
        return (
          <View style={styles.grid}>
            {CONTEXTS.map((c) => (
              <OptionCard
                key={c}
                selected={context === c}
                title={t(`cust.ctx.${c}` as TKey)}
                desc={t(`cust.ctx.${c}.desc` as TKey)}
                onPress={() => setContext(c)}
              />
            ))}
          </View>
        );
      case 4:
        return (
          <View style={styles.stepBody}>
            <Text style={styles.fieldLabel}>{t('cust.length')}</Text>
            <View style={styles.segmentRow}>
              {LENGTHS.map((l) => (
                <Segment
                  key={l}
                  active={length === l}
                  label={t(`cust.len.${l}` as TKey)}
                  sub={t(`cust.len.${l}.desc` as TKey)}
                  onPress={() => setLength(l)}
                />
              ))}
            </View>

            <Text style={styles.fieldLabel}>{t('cust.tone')}</Text>
            <View style={styles.segmentRow}>
              {STYLES.map((v) => (
                <Segment
                  key={v}
                  active={style === v}
                  label={t(`cust.style.${v}` as TKey)}
                  sub={t(`cust.style.${v}.desc` as TKey)}
                  onPress={() => setStyle(v)}
                />
              ))}
            </View>

            <Text style={styles.fieldLabel}>{t('cust.language')}</Text>
            <View style={[styles.segmentRow, { flexDirection: 'row', flexWrap: 'wrap' }]}>
              {LANGS.map((l) => (
                <TouchableOpacity
                  key={l}
                  style={[styles.langPill, lang === l && styles.segmentActive]}
                  onPress={() => setLang(l)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: lang === l }}
                >
                  <Text style={[styles.segmentLabel, lang === l && styles.segmentLabelActive]}>{LANG_NATIVE[l]}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );
      case 5:
        return (
          <View style={styles.stepBody}>
            <View style={styles.summaryCard}>
              <Text style={styles.summarySectionLabel}>{t('cust.sum.topic')}</Text>
              <Text style={styles.summaryTopic}>{topicText.trim()}</Text>
              {extra.trim() ? (
                <>
                  <View style={styles.summaryDivider} />
                  <Text style={styles.summarySectionLabel}>{t('cust.extraLabel')}</Text>
                  <Text style={styles.summaryExtra}>{extra.trim()}</Text>
                </>
              ) : null}
            </View>
            <View style={styles.summaryGrid}>
              <SummaryTile label={t('cust.sum.goal')} value={goal && t(`cust.goal.${goal}` as TKey)} />
              <SummaryTile label={t('cust.sum.level')} value={level && t(`cust.level.${level}` as TKey)} />
              <SummaryTile label={t('cust.sum.context')} value={context && t(`cust.ctx.${context}` as TKey)} />
              <SummaryTile label={t('cust.length')} value={`${t(`cust.len.${length}` as TKey)} · ${t(`cust.len.${length}.desc` as TKey)}`} />
              <SummaryTile label={t('cust.format')} value={t(`cust.format.${format}` as TKey)} />
              <SummaryTile label={t('cust.tone')} value={t(`cust.style.${style}` as TKey)} />
              <SummaryTile label={t('cust.language')} value={LANG_NATIVE[lang]} />
            </View>
          </View>
        );
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={back}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={t('common.back')}
        >
          <Icon name={step === 0 ? 'close' : 'chevronLeft'} size={22} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('cust.header')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.progressRow}>
        {STEP_KEYS.map((_, i) => (
          <View
            key={i}
            style={[styles.progressDot, i === step && styles.progressDotActive, i < step && styles.progressDotDone]}
          />
        ))}
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 140 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.stepHeader}>
          <Text style={styles.stepNum}>{String(step + 1).padStart(2, '0')}</Text>
          <Text style={styles.stepHeaderTitle}>{t(current.title)}</Text>
          <Text style={styles.stepHeaderHint}>{t(current.hint)}</Text>
        </View>
        <Animated.View style={{ opacity: fadeAnim }}>{renderStep()}</Animated.View>
      </ScrollView>

      <View style={[styles.bottomNav, { paddingBottom: insets.bottom + 16 }]}>
        {step > 0 ? (
          <TouchableOpacity style={styles.navGhost} onPress={back} activeOpacity={0.8}>
            <Icon name="chevronLeft" size={18} color={colors.ink} />
            <Text style={styles.navGhostText}>{t('common.back')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.navGhostPlaceholder} />
        )}
        <TouchableOpacity
          style={[styles.navPrimary, !canNext() && styles.navPrimaryDisabled]}
          onPress={next}
          disabled={!canNext()}
          activeOpacity={0.88}
        >
          <Text style={styles.navPrimaryText}>{step === LAST_STEP ? t('cust.start') : t('common.next')}</Text>
          <Icon name="arrowRight" size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function Segment({ active, label, sub, onPress }: { active: boolean; label: string; sub: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.segment, active && styles.segmentActive]}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{label}</Text>
      <Text style={styles.segmentSub}>{sub}</Text>
    </TouchableOpacity>
  );
}

function OptionCard({
  selected,
  title,
  desc,
  onPress,
}: {
  selected: boolean;
  title: string;
  desc: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.optionCard, selected && styles.optionCardSelected]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
    >
      <View style={[styles.optionCheck, selected && styles.optionCheckSelected]}>
        {selected && <Icon name="check" size={14} color="#FFFFFF" />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.optionTitle, selected && styles.optionTitleSelected]}>{title}</Text>
        <Text style={styles.optionDesc}>{desc}</Text>
      </View>
    </TouchableOpacity>
  );
}

function SummaryTile({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.summaryTile}>
      <Text style={styles.summaryTileLabel}>{label}</Text>
      <Text style={styles.summaryTileValue}>{value ?? '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  formatRow: {
    flexDirection: 'row',
    gap: space.sm,
  },
  formatCard: {
    flex: 1,
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    borderWidth: 2,
    borderColor: colors.line,
  },
  formatLabel: {
    ...type.labelLg,
    color: colors.ink,
  },
  formatAvatars: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: space.xs,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    marginTop: space.xl,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.hostASoft,
  },
  quickBtnText: {
    ...type.labelLg,
    color: colors.primary,
  },
  langPill: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },

  // Header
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...type.headline,
    color: colors.ink,
  },

  // Progress
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: space.sm,
  },
  progressDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.line,
  },
  progressDotActive: {
    width: 20,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  progressDotDone: {
    backgroundColor: colors.primary,
  },

  // Step header (big title)
  stepHeader: {
    paddingHorizontal: space.edge,
    marginTop: space.xl,
    gap: 4,
  },
  stepNum: {
    ...type.micro,
    color: colors.primary,
    letterSpacing: 1.2,
  },
  stepHeaderTitle: {
    ...type.title,
    color: colors.ink,
  },
  stepHeaderHint: {
    ...type.bodyLg,
    color: colors.muted,
  },

  // Body container per step
  stepBody: {
    paddingHorizontal: space.edge,
    paddingTop: space.xl,
    gap: space.lg,
  },

  // Step 1 — we show full titles; keep these for internal use only
  stepPill: {
    alignSelf: 'flex-start',
  },
  stepPillText: {
    ...type.micro,
    color: colors.muted,
  },
  stepPillLabel: {
    color: colors.muted,
    letterSpacing: 0.8,
  },
  stepTitle: {
    ...type.title,
    color: colors.ink,
  },
  stepHint: {
    ...type.bodyLg,
    color: colors.muted,
  },

  // Topic input card
  inputCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    ...shadow.card,
  },
  topicInput: {
    ...type.bodyLg,
    color: colors.ink,
    minHeight: 110,
    textAlignVertical: 'top',
  },
  charCount: {
    ...type.micro,
    color: colors.faint,
    textAlign: 'right',
    marginTop: 4,
  },

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginVertical: space.sm,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: colors.line,
  },
  dividerText: {
    ...type.micro,
    color: colors.muted,
  },

  // Mic recorder
  micLabel: {
    ...type.label,
    color: colors.muted,
    letterSpacing: 0.5,
  },
  micBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.hostASoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  micBtnRecording: {
    backgroundColor: '#FFD9DE',
  },
  micWaves: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
  },
  micWave: {
    width: 4,
    borderRadius: 2,
    backgroundColor: '#FD7DD4',
  },
  micHint: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
  },

  // Extra context
  extraCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    ...shadow.card,
  },
  extraLabel: {
    ...type.label,
    color: colors.muted,
    marginBottom: space.sm,
  },
  extraInput: {
    ...type.body,
    color: colors.ink,
    minHeight: 80,
    textAlignVertical: 'top',
  },

  // Option grid for steps 2/3/4
  grid: {
    gap: space.md,
    paddingHorizontal: space.edge,
    paddingTop: space.xl,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    borderWidth: 2,
    borderColor: colors.line,
    gap: space.md,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.hostASoft,
  },
  optionCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  optionCheckSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  optionTitle: {
    ...type.title2,
    color: colors.ink,
  },
  optionTitleSelected: {
    color: colors.primary,
  },
  optionDesc: {
    ...type.bodySm,
    color: colors.muted,
    marginTop: 2,
  },

  // Segment rows for step 5
  fieldLabel: {
    ...type.label,
    color: colors.muted,
    letterSpacing: 0.5,
  },
  segmentRow: {
    gap: space.sm,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    borderWidth: 2,
    borderColor: colors.line,
  },
  segmentActive: {
    borderColor: colors.primary,
    backgroundColor: colors.hostASoft,
  },
  segmentLabel: {
    ...type.title2,
    color: colors.ink,
  },
  segmentLabelActive: {
    color: colors.primary,
  },
  segmentSub: {
    ...type.bodySm,
    color: colors.muted,
  },

  // Summary (step 6)
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    ...shadow.card,
    gap: space.sm,
  },
  summarySectionLabel: {
    ...type.micro,
    color: colors.muted,
    letterSpacing: 0.5,
    marginTop: space.xs,
  },
  summaryTopic: {
    ...type.title2,
    color: colors.ink,
  },
  summaryExtra: {
    ...type.body,
    color: colors.inkSoft,
    lineHeight: 22,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: space.xs,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
    marginTop: space.sm,
  },
  summaryTile: {
    width: '31%',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: space.md,
  },
  summaryTileLabel: {
    ...type.micro,
    color: colors.muted,
    letterSpacing: 0.5,
  },
  summaryTileValue: {
    ...type.labelLg,
    color: colors.ink,
    marginTop: 4,
  },

  // Bottom nav
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: space.edge,
    paddingTop: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: `${colors.bg}F2`,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
  },
  navGhost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
  },
  navGhostPlaceholder: {
    width: 88,
    height: 36,
  },
  navGhostText: {
    ...type.labelLg,
    color: colors.ink,
  },
  navPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    paddingHorizontal: space.xl,
    paddingVertical: space.md + 2,
    ...shadow.glow,
  },
  navPrimaryDisabled: {
    opacity: 0.45,
  },
  navPrimaryText: {
    ...type.labelLg,
    color: '#FFFFFF',
  },
});
