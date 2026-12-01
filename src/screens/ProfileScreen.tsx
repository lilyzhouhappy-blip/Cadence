import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon, type IconName } from '../components/Icon';
import { SheetModal } from '../components/SheetModal';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { LanguageSheet } from '../components/LanguageSheet';
import { lastNDays, useApp } from '../store/AppContext';
import { fmtMinutes, LANG_NATIVE, useT } from '../i18n';
import { PLAYBACK_SPEEDS } from '../data/catalog';
import { SUPPORT_EMAIL } from '../config/env';
import { courseCompleted } from '../types';
import type { Nav } from '../navigation';

interface Props {
  nav: Nav;
}

const GOALS = [5, 10, 15, 20, 30, 45];

export function ProfileScreen({ nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t, locale } = useT();
  const app = useApp();
  const { profile, settings, updateSettings, setProfileName, notes, bookmarks, courses, streak, totalSeconds, listening } = app;

  const [editName, setEditName] = useState(false);
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [showLang, setShowLang] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const week = lastNDays(listening, 7);
  const maxMin = Math.max(settings.dailyGoalMin, ...week.map((d) => d.seconds / 60), 1);
  const completed = courses.filter(courseCompleted).length;
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const stats: { label: string; value: string; icon: IconName; tint: string }[] = [
    { label: t('profile.streak'), value: String(streak), icon: 'sparkle', tint: colors.hostASoft },
    { label: t('profile.totalTime'), value: fmtMinutes(t, totalSeconds / 60), icon: 'headphones', tint: colors.greenSoft },
    { label: t('profile.completed'), value: String(completed), icon: 'check', tint: colors.purpleSoft },
    { label: t('profile.notes'), value: String(notes.length), icon: 'edit', tint: colors.pinkSoft },
  ];

  const sendFeedback = () => {
    const subject = encodeURIComponent(`Cadence feedback (v${version})`);
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${subject}`).catch(() => {});
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + 120 }]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <TouchableOpacity
        style={styles.headerCard}
        onPress={() => {
          setNameDraft(profile.name);
          setEditName(true);
        }}
        activeOpacity={0.9}
      >
        <View style={styles.avatar}>
          {profile.name ? (
            <Text style={styles.avatarText}>{profile.name.charAt(0).toUpperCase()}</Text>
          ) : (
            <Icon name="user" size={32} color="#FFFFFF" />
          )}
        </View>
        <View style={styles.nameRow}>
          <Text style={styles.name}>{profile.name || t('profile.addName')}</Text>
          <Icon name="edit" size={16} color={colors.muted} />
        </View>
        <Text style={styles.localNote}>{t('profile.localNote')}</Text>
      </TouchableOpacity>

      {/* Stats */}
      <View style={styles.statsGrid}>
        {stats.map((s) => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: s.tint }]}>
            <Icon name={s.icon} size={18} color={colors.ink} />
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Weekly chart */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{t('profile.thisWeek')}</Text>
          <Text style={styles.cardMeta}>{t('profile.goalPerDay', { n: settings.dailyGoalMin })}</Text>
        </View>
        <View style={styles.chart}>
          <View style={[styles.goalLine, { bottom: 18 + (settings.dailyGoalMin / maxMin) * 112 }]} />
          {week.map((d) => {
            const min = d.seconds / 60;
            const met = min >= settings.dailyGoalMin;
            return (
              <View key={d.key} style={styles.barCol}>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.bar,
                      { height: `${Math.max(2, (min / maxMin) * 100)}%`, backgroundColor: met ? colors.primary : colors.purple },
                    ]}
                  />
                </View>
                <Text style={styles.barLabel}>{d.date.toLocaleDateString(locale, { weekday: 'narrow' })}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.fieldLabel}>{t('profile.dailyGoal')}</Text>
        <View style={styles.chipRow}>
          {GOALS.map((g) => (
            <Chip key={g} label={t('unit.min', { n: g })} active={settings.dailyGoalMin === g} onPress={() => updateSettings({ dailyGoalMin: g })} />
          ))}
        </View>
      </View>

      {/* Notes & bookmarks */}
      <TouchableOpacity style={styles.rowCard} onPress={() => nav.push({ name: 'notes' })} activeOpacity={0.85}>
        <View style={[styles.settingIcon, { backgroundColor: colors.purpleSoft }]}>
          <Icon name="bookmark" size={18} color={colors.ink} />
        </View>
        <Text style={styles.settingLabel}>{t('notes.title')}</Text>
        <Text style={styles.settingValue}>{notes.length + bookmarks.length}</Text>
        <Icon name="chevronRight" size={18} color={colors.faint} />
      </TouchableOpacity>

      {/* Playback & app settings */}
      <Text style={styles.sectionTitle}>{t('profile.settings')}</Text>
      <View style={styles.settingsCard}>
        <SettingRow icon="globe" tint={colors.hostASoft} label={t('settings.language')} onPress={() => setShowLang(true)}>
          <Text style={styles.settingValue}>
            {settings.uiLanguage === 'system' ? t('settings.followSystem') : LANG_NATIVE[settings.uiLanguage]}
          </Text>
          <Icon name="chevronRight" size={18} color={colors.faint} />
        </SettingRow>
        <Sep />
        <View style={styles.settingBlock}>
          <View style={styles.settingRowInner}>
            <View style={[styles.settingIcon, { backgroundColor: colors.purpleSoft }]}>
              <Icon name="play" size={16} color={colors.ink} />
            </View>
            <Text style={styles.settingLabel}>{t('settings.defaultSpeed')}</Text>
          </View>
          <View style={[styles.chipRow, { marginTop: space.sm }]}>
            {PLAYBACK_SPEEDS.map((s) => (
              <Chip key={s} label={`${s}x`} active={settings.defaultSpeed === s} onPress={() => updateSettings({ defaultSpeed: s })} />
            ))}
          </View>
        </View>
        <Sep />
        <SettingRow icon="cc" tint={colors.greenSoft} label={t('settings.subtitles')}>
          <Switch
            value={settings.subtitles}
            onValueChange={(v) => updateSettings({ subtitles: v })}
            trackColor={{ false: colors.line, true: colors.primary }}
          />
        </SettingRow>
        <Sep />
        <SettingRow icon="skipNext" tint={colors.orangeSoft} label={t('settings.autoplayNext')}>
          <Switch
            value={settings.autoplayNext}
            onValueChange={(v) => updateSettings({ autoplayNext: v })}
            trackColor={{ false: colors.line, true: colors.primary }}
          />
        </SettingRow>
        <Sep />
        <SettingRow icon="sparkle" tint={colors.pinkSoft} label={t('settings.haptics')}>
          <Switch
            value={settings.haptics}
            onValueChange={(v) => updateSettings({ haptics: v })}
            trackColor={{ false: colors.line, true: colors.primary }}
          />
        </SettingRow>
      </View>

      {/* About */}
      <Text style={styles.sectionTitle}>{t('profile.about')}</Text>
      <View style={styles.settingsCard}>
        <SettingRow icon="info" tint={colors.hostASoft} label={t('legal.ai')} onPress={() => nav.push({ name: 'legal', doc: 'ai' })}>
          <Icon name="chevronRight" size={18} color={colors.faint} />
        </SettingRow>
        <Sep />
        <SettingRow icon="lock" tint={colors.greenSoft} label={t('legal.privacy')} onPress={() => nav.push({ name: 'legal', doc: 'privacy' })}>
          <Icon name="chevronRight" size={18} color={colors.faint} />
        </SettingRow>
        <Sep />
        <SettingRow icon="doc" tint={colors.purpleSoft} label={t('legal.terms')} onPress={() => nav.push({ name: 'legal', doc: 'terms' })}>
          <Icon name="chevronRight" size={18} color={colors.faint} />
        </SettingRow>
        <Sep />
        <SettingRow icon="mail" tint={colors.pinkSoft} label={t('profile.feedback')} onPress={sendFeedback}>
          <Icon name="chevronRight" size={18} color={colors.faint} />
        </SettingRow>
        <Sep />
        <SettingRow icon="headphones" tint={colors.orangeSoft} label={t('profile.version')}>
          <Text style={styles.settingValue}>v{version}</Text>
        </SettingRow>
      </View>

      <TouchableOpacity style={styles.resetBtn} onPress={() => setConfirmReset(true)}>
        <Icon name="trash" size={16} color="#D64545" />
        <Text style={styles.resetText}>{t('profile.reset')}</Text>
      </TouchableOpacity>

      {/* Name editor */}
      <SheetModal visible={editName} onClose={() => setEditName(false)}>
        <Text style={styles.sheetTitle}>{t('profile.yourName')}</Text>
        <TextInput
          style={styles.nameInput}
          value={nameDraft}
          onChangeText={setNameDraft}
          placeholder={t('profile.namePlaceholder')}
          placeholderTextColor={colors.faint}
          maxLength={40}
          autoFocus
          onSubmitEditing={() => {
            setProfileName(nameDraft);
            setEditName(false);
          }}
        />
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={() => {
            setProfileName(nameDraft);
            setEditName(false);
          }}
        >
          <Text style={styles.saveText}>{t('common.save')}</Text>
        </TouchableOpacity>
      </SheetModal>

      <LanguageSheet
        visible={showLang}
        value={settings.uiLanguage}
        onChange={(v) => updateSettings({ uiLanguage: v })}
        onClose={() => setShowLang(false)}
      />

      <ConfirmSheet
        visible={confirmReset}
        title={t('profile.resetTitle')}
        body={t('profile.resetBody')}
        confirmLabel={t('profile.resetConfirm')}
        destructive
        onConfirm={() => {
          app.resetAll();
        }}
        onClose={() => setConfirmReset(false)}
      />
    </ScrollView>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.chip, active && styles.chipActive]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function SettingRow({
  icon,
  tint,
  label,
  onPress,
  children,
}: {
  icon: IconName;
  tint: string;
  label: string;
  onPress?: () => void;
  children?: React.ReactNode;
}) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper style={styles.settingRow} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.settingIcon, { backgroundColor: tint }]}>
        <Icon name={icon} size={16} color={colors.ink} />
      </View>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.settingRight}>{children}</View>
    </Wrapper>
  );
}

function Sep() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space.edge, gap: space.lg },
  headerCard: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: space.xl,
    gap: space.sm,
    ...shadow.card,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...type.hero2, color: '#FFFFFF' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { ...type.title2, color: colors.ink },
  localNote: { ...type.micro, color: colors.muted, textAlign: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  statCard: { width: '47.5%', flexGrow: 1, borderRadius: radii.lg, padding: space.lg, gap: 4 },
  statValue: { ...type.title2, color: colors.ink, marginTop: space.xs },
  statLabel: { ...type.micro, color: colors.inkSoft },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: space.lg, ...shadow.card },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  cardTitle: { ...type.headline, color: colors.ink },
  cardMeta: { ...type.micro, color: colors.muted },
  chart: { flexDirection: 'row', height: 130, marginTop: space.lg, gap: space.sm },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.faint,
  },
  barCol: { flex: 1, alignItems: 'center' },
  barTrack: { flex: 1, width: '70%', maxWidth: 28, justifyContent: 'flex-end', marginBottom: 2 },
  bar: { width: '100%', borderRadius: 6 },
  barLabel: { ...type.micro, color: colors.muted, height: 16 },
  fieldLabel: { ...type.label, color: colors.muted, marginTop: space.lg, marginBottom: space.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { ...type.label, color: colors.ink },
  chipTextActive: { color: '#FFFFFF' },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    ...shadow.card,
  },
  sectionTitle: { ...type.headline, color: colors.ink, marginTop: space.sm },
  settingsCard: { backgroundColor: colors.surface, borderRadius: radii.lg, paddingHorizontal: space.lg, ...shadow.card },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md, minHeight: 56 },
  settingBlock: { paddingVertical: space.md },
  settingRowInner: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  settingIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { ...type.body, color: colors.ink, flex: 1 },
  settingRight: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  settingValue: { ...type.bodySm, color: colors.muted },
  separator: { height: 1, backgroundColor: colors.line },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    marginTop: space.sm,
  },
  resetText: { ...type.label, color: '#D64545' },
  sheetTitle: { ...type.title2, color: colors.ink, marginBottom: space.lg },
  nameInput: {
    ...type.bodyLg,
    color: colors.ink,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  saveBtn: {
    marginTop: space.lg,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  saveText: { ...type.labelLg, color: '#FFFFFF' },
});
