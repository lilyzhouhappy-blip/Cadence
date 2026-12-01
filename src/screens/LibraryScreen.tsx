import React, { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon, type IconName } from '../components/Icon';
import { CourseCard } from '../components/CourseCard';
import { SheetModal } from '../components/SheetModal';
import { ConfirmSheet } from '../components/ConfirmSheet';
import { useApp } from '../store/AppContext';
import { useT, type TKey } from '../i18n';
import { courseCompleted, courseDownloaded, courseProgress, type Course } from '../types';
import type { Nav } from '../navigation';

type FilterKey = 'all' | 'inProgress' | 'completed' | 'favorites' | 'downloaded';

const FILTERS: { key: FilterKey; label: TKey }[] = [
  { key: 'all', label: 'library.all' },
  { key: 'inProgress', label: 'library.inProgress' },
  { key: 'completed', label: 'library.completed' },
  { key: 'favorites', label: 'library.favorites' },
  { key: 'downloaded', label: 'library.downloaded' },
];

interface Props {
  nav: Nav;
}

export function LibraryScreen({ nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const { courses, toggleFavorite, deleteCourse } = useApp();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState<Course | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Course | null>(null);

  const sorted = useMemo(
    () =>
      [...courses].sort((a, b) => (b.lastPlayedAt ?? b.createdAt).localeCompare(a.lastPlayedAt ?? a.createdAt)),
    [courses],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sorted.filter((c) => {
      if (q && !`${c.title} ${c.topic} ${c.summary}`.toLowerCase().includes(q)) return false;
      switch (filter) {
        case 'inProgress': {
          const p = courseProgress(c);
          return p > 0 && !courseCompleted(c);
        }
        case 'completed':
          return courseCompleted(c);
        case 'favorites':
          return c.favorite;
        case 'downloaded':
          return courseDownloaded(c);
        default:
          return true;
      }
    });
  }, [sorted, filter, query]);

  const stats = useMemo(
    () => ({
      total: courses.length,
      completed: courses.filter(courseCompleted).length,
      inProgress: courses.filter((c) => courseProgress(c) > 0 && !courseCompleted(c)).length,
    }),
    [courses],
  );

  // Let the menu sheet finish closing before navigating or opening another sheet.
  const menuAction = (fn: () => void) => () => {
    setMenuFor(null);
    setTimeout(fn, 350);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t('library.title')}</Text>
      </View>

      <View style={styles.searchRow}>
        <Icon name="search" size={16} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder={t('library.search')}
          placeholderTextColor={colors.faint}
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
        />
        {query ? (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Icon name="close" size={14} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContent}>
          {FILTERS.map((f) => {
            const active = f.key === filter;
            return (
              <TouchableOpacity
                key={f.key}
                style={[styles.pill, active && styles.pillActive]}
                onPress={() => setFilter(f.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{t(f.label)}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.statsRow}>
        <StatCard n={stats.total} label={t('library.statTotal')} bg={colors.hostASoft} fg={colors.primary} />
        <StatCard n={stats.inProgress} label={t('library.inProgress')} bg={colors.purpleSoft} fg="#5B45D6" />
        <StatCard n={stats.completed} label={t('library.completed')} bg={colors.greenSoft} fg="#3E8A2E" />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <CourseCard
            course={item}
            onPress={() => nav.push({ name: 'player', courseId: item.id })}
            onLongPress={() => setMenuFor(item)}
            onMore={() => setMenuFor(item)}
          />
        )}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 160 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Icon name="headphones" size={30} color={colors.faint} />
            </View>
            <Text style={styles.emptyTitle}>{t('library.emptyTitle')}</Text>
            <Text style={styles.emptySub}>{t('library.emptySub')}</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => nav.push({ name: 'customize' })}>
              <Icon name="plus" size={16} color="#FFFFFF" />
              <Text style={styles.emptyBtnText}>{t('library.new')}</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 92 }]}
        onPress={() => nav.push({ name: 'customize' })}
        accessibilityLabel={t('library.new')}
      >
        <Icon name="plus" size={26} color="#FFFFFF" />
      </TouchableOpacity>

      <SheetModal visible={menuFor !== null} onClose={() => setMenuFor(null)}>
        {menuFor && (
          <>
            <Text style={styles.menuTitle} numberOfLines={2}>
              {menuFor.title}
            </Text>
            <MenuRow icon="play" label={t('library.open')} onPress={menuAction(() => nav.push({ name: 'player', courseId: menuFor.id }))} />
            <MenuRow icon="map" label={t('outline.title')} onPress={menuAction(() => nav.push({ name: 'outline', courseId: menuFor.id }))} />
            <MenuRow
              icon={menuFor.favorite ? 'starFill' : 'star'}
              label={menuFor.favorite ? t('library.unfavorite') : t('library.favorite')}
              onPress={menuAction(() => toggleFavorite(menuFor.id))}
            />
            <MenuRow icon="doc" label={t('player.allNotes')} onPress={menuAction(() => nav.push({ name: 'notes', courseId: menuFor.id }))} />
            <MenuRow icon="trash" label={t('common.delete')} danger onPress={menuAction(() => setConfirmDelete(menuFor))} />
          </>
        )}
      </SheetModal>

      <ConfirmSheet
        visible={confirmDelete !== null}
        title={t('library.deleteTitle')}
        body={t('library.deleteBody', { title: confirmDelete?.title ?? '' })}
        confirmLabel={t('common.delete')}
        destructive
        onConfirm={() => confirmDelete && deleteCourse(confirmDelete.id)}
        onClose={() => setConfirmDelete(null)}
      />
    </View>
  );
}

function StatCard({ n, label, bg, fg }: { n: number; label: string; bg: string; fg: string }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <Text style={[styles.statNum, { color: fg }]}>{n}</Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function MenuRow({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} accessibilityRole="button">
      <Icon name={icon} size={20} color={danger ? '#D64545' : colors.ink} />
      <Text style={[styles.menuText, danger && { color: '#D64545' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: space.edge, paddingTop: space.xxl, paddingBottom: space.md },
  headerTitle: { ...type.title, color: colors.ink },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginHorizontal: space.edge,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  searchInput: { flex: 1, ...type.body, color: colors.ink, paddingVertical: 6 },
  tabsContent: { gap: space.sm, paddingHorizontal: space.edge, paddingVertical: space.md },
  pill: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm + 2,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pillActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { ...type.label, color: colors.ink },
  pillTextActive: { color: '#FFFFFF' },
  statsRow: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.edge, marginBottom: space.md },
  statCard: { flex: 1, borderRadius: radii.md, paddingVertical: space.md, alignItems: 'center' },
  statNum: { ...type.title2 },
  statLabel: { ...type.micro, color: colors.inkSoft },
  listContent: { paddingHorizontal: space.edge, gap: space.md },
  emptyState: { alignItems: 'center', paddingVertical: space.xxxl, gap: space.md },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { ...type.headline, color: colors.ink },
  emptySub: { ...type.bodySm, color: colors.muted, textAlign: 'center', paddingHorizontal: space.xl },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    marginTop: space.sm,
  },
  emptyBtnText: { ...type.labelLg, color: '#FFFFFF' },
  fab: {
    position: 'absolute',
    right: space.edge,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.glow,
  },
  menuTitle: { ...type.headline, color: colors.ink, marginBottom: space.sm },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md + 2 },
  menuText: { ...type.bodyLg, color: colors.ink },
});
