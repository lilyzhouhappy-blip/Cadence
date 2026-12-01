import React, { useMemo, useState } from 'react';
import {
  FlatList,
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
import { CourseCard } from '../components/CourseCard';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../store/AppContext';
import { useT } from '../i18n';
import { categoryOf, TOPIC_IDEAS } from '../data/catalog';
import { courseCompleted, courseProgress } from '../types';
import type { Nav } from '../navigation';

interface Props {
  nav: Nav;
}

function greetingKey(): 'home.morning' | 'home.afternoon' | 'home.evening' {
  const h = new Date().getHours();
  if (h < 12) return 'home.morning';
  if (h < 18) return 'home.afternoon';
  return 'home.evening';
}

export function HomeScreen({ nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useT();
  const { profile, courses, searchHistory, addSearch, clearSearch, streak, todaySeconds, settings } = useApp();
  const [query, setQuery] = useState('');

  const continueLearning = useMemo(
    () =>
      courses
        .filter((c) => !courseCompleted(c) && (courseProgress(c) > 0 || !c.isSample))
        .sort((a, b) => (b.lastPlayedAt ?? b.createdAt).localeCompare(a.lastPlayedAt ?? a.createdAt))
        .slice(0, 8),
    [courses],
  );
  const sample = courses.find((c) => c.isSample && courseProgress(c) === 0);

  const todayMin = Math.floor(todaySeconds / 60);
  const goal = settings.dailyGoalMin;

  const submit = (topic?: string) => {
    const q = (topic ?? query).trim();
    if (q.length < 2) return;
    addSearch(q);
    nav.push({ name: 'customize', topic: q });
    setQuery('');
  };

  const name = profile.name.trim();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
      >
        {/* Greeting */}
        <View style={styles.greetingWrap}>
          <Text style={styles.hero}>
            {name ? t('home.greetName', { greet: t(greetingKey()), name }) : t(greetingKey())}
          </Text>
          <Text style={styles.subtitle}>{t('home.subtitle')}</Text>
        </View>

        {/* Daily goal */}
        <TouchableOpacity style={styles.goalCard} activeOpacity={0.9} onPress={() => nav.goTab('profile')}>
          <View style={styles.goalTop}>
            <View style={styles.goalLeft}>
              <Icon name="headphones" size={18} color={colors.primary} />
              <Text style={styles.goalText}>{t('home.todayGoal', { n: todayMin, goal })}</Text>
            </View>
            <View style={styles.streakBadge}>
              <Icon name="sparkle" size={13} color={colors.primary} />
              <Text style={styles.streakText}>{t('home.streak', { n: streak })}</Text>
            </View>
          </View>
          <ProgressBar progress={goal > 0 ? Math.min(1, todayMin / goal) : 0} height={8} style={{ marginTop: space.md }} />
        </TouchableOpacity>

        {/* Topic input — primary action */}
        <View style={styles.askCard}>
          <Text style={styles.askTitle}>{t('home.askTitle')}</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder={t('home.placeholder')}
              placeholderTextColor={colors.faint}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => submit()}
              returnKeyType="go"
              maxLength={200}
              accessibilityLabel={t('home.askTitle')}
            />
            <TouchableOpacity
              style={[styles.goBtn, query.trim().length < 2 && styles.goBtnDisabled]}
              onPress={() => submit()}
              disabled={query.trim().length < 2}
              accessibilityRole="button"
              accessibilityLabel={t('home.build')}
            >
              <Icon name="arrowRight" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.askHint}>{t('home.askHint')}</Text>
        </View>

        {/* Recent searches */}
        {searchHistory.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>{t('home.recent')}</Text>
              <TouchableOpacity onPress={clearSearch} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={styles.clearAllText}>{t('common.clear')}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipList}>
              {searchHistory.map((q) => (
                <TouchableOpacity key={q} style={styles.chip} onPress={() => submit(q)}>
                  <Icon name="clock" size={13} color={colors.muted} />
                  <Text style={styles.chipText} numberOfLines={1}>
                    {q}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Continue learning */}
        {continueLearning.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>{t('home.continue')}</Text>
              <TouchableOpacity onPress={() => nav.goTab('library')}>
                <Text style={styles.clearAllText}>{t('common.seeAll')}</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={continueLearning}
              keyExtractor={(c) => c.id}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hList}
              renderItem={({ item }) => (
                <CourseCard course={item} variant="vertical" onPress={() => nav.push({ name: 'player', courseId: item.id })} />
              )}
            />
          </View>
        )}

        {/* Sample course for first-timers */}
        {sample && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('home.tryThis')}</Text>
            <CourseCard course={sample} onPress={() => nav.push({ name: 'player', courseId: sample.id })} />
          </View>
        )}

        {/* Ideas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('home.ideas')}</Text>
          <View style={styles.ideaList}>
            {TOPIC_IDEAS[lang].map((idea) => {
              const cat = categoryOf(idea.category);
              return (
                <TouchableOpacity
                  key={idea.topic}
                  style={styles.ideaItem}
                  onPress={() => submit(idea.topic)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                >
                  <View style={[styles.ideaIcon, { backgroundColor: cat.color }]}>
                    <Icon name={cat.icon} size={16} color={colors.ink} />
                  </View>
                  <Text style={styles.ideaText} numberOfLines={1}>
                    {idea.topic}
                  </Text>
                  <Icon name="chevronRight" size={18} color={colors.faint} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  greetingWrap: { paddingHorizontal: space.edge, marginTop: space.xxl, gap: space.xs },
  hero: { ...type.hero2, color: colors.ink },
  subtitle: { ...type.bodyLg, color: colors.muted },

  goalCard: {
    marginHorizontal: space.edge,
    marginTop: space.xl,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    ...shadow.card,
  },
  goalTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  goalLeft: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexShrink: 1 },
  goalText: { ...type.labelLg, color: colors.ink, flexShrink: 1 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.hostASoft,
  },
  streakText: { ...type.label, color: colors.primary },

  askCard: {
    marginHorizontal: space.edge,
    marginTop: space.lg,
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: space.lg,
    ...shadow.glow,
  },
  askTitle: { ...type.title2, color: '#FFFFFF', marginBottom: space.md },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingLeft: space.lg,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: { flex: 1, ...type.bodyLg, color: colors.ink, paddingVertical: 8 },
  goBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goBtnDisabled: { opacity: 0.35 },
  askHint: { ...type.bodySm, color: 'rgba(255,255,255,0.85)', marginTop: space.md },

  section: { marginTop: space.xxl, paddingHorizontal: space.edge },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  sectionLabel: { ...type.label, color: colors.muted },
  sectionTitle: { ...type.headline, color: colors.ink, marginBottom: space.md },
  clearAllText: { ...type.label, color: colors.primary },

  chipList: { gap: space.sm, paddingRight: space.edge },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipText: { ...type.label, color: colors.inkSoft, maxWidth: 160 },

  hList: { gap: space.md, paddingRight: space.edge },

  ideaList: { gap: space.sm },
  ideaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    ...shadow.card,
  },
  ideaIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space.md,
  },
  ideaText: { flex: 1, ...type.body, color: colors.ink },
});
