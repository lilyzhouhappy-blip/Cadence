import React, { useMemo, useState } from 'react';
import { FlatList, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon } from '../components/Icon';
import { SheetModal } from '../components/SheetModal';
import { NoteInput } from '../components/NoteInput';
import { useApp } from '../store/AppContext';
import { fmtDate, useT, type TKey } from '../i18n';
import { NOTE_COLORS } from '../data/catalog';
import type { Bookmark, Note } from '../types';
import type { Nav } from '../navigation';

type Tab = 'notes' | 'bookmarks';

interface Props {
  courseId?: string;
  nav: Nav;
}

const COLOR_LABEL: Record<Note['color'], TKey> = {
  yellow: 'note.color.yellow',
  pink: 'note.color.pink',
  blue: 'note.color.blue',
  green: 'note.color.green',
};

export function NotesScreen({ courseId, nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t, locale } = useT();
  const { notes, bookmarks, courses, deleteNote, deleteBookmark, updateNote } = useApp();
  const [tab, setTab] = useState<Tab>('notes');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Note | null>(null);

  const course = courseId ? courses.find((c) => c.id === courseId) : undefined;
  const q = query.trim().toLowerCase();

  const visibleNotes = useMemo(
    () =>
      notes.filter(
        (n) =>
          (!courseId || n.courseId === courseId) &&
          (!q || `${n.text} ${n.quote ?? ''} ${n.courseTitle}`.toLowerCase().includes(q)),
      ),
    [notes, courseId, q],
  );
  const visibleBookmarks = useMemo(
    () =>
      bookmarks.filter(
        (b) => (!courseId || b.courseId === courseId) && (!q || `${b.label} ${b.courseTitle}`.toLowerCase().includes(q)),
      ),
    [bookmarks, courseId, q],
  );

  const courseExists = (id: string) => courses.some((c) => c.id === id);

  const exportNotes = () => {
    if (visibleNotes.length === 0) return;
    const header = course ? `${course.title}\n\n` : '';
    const body = visibleNotes
      .map((n) => {
        const where = `${n.courseTitle} · ${t('notes.sectionN', { n: n.sectionIndex + 1 })}`;
        return `• ${n.text}${n.quote ? `\n  “${n.quote}”` : ''}\n  — ${where}`;
      })
      .join('\n\n');
    Share.share({ message: `${header}${body}\n\n${t('notes.exportFooter')}` }).catch(() => {});
  };

  const renderNote = ({ item }: { item: Note }) => {
    const palette = NOTE_COLORS[item.color];
    return (
      <TouchableOpacity
        style={[styles.noteCard, { backgroundColor: palette.bg }]}
        onPress={() => courseExists(item.courseId) && nav.openPlayer(item.courseId, item.sectionIndex, item.lineIndex)}
        onLongPress={() => setEditing(item)}
        activeOpacity={0.85}
      >
        <View style={[styles.noteBar, { backgroundColor: palette.border }]} />
        <View style={styles.noteBody}>
          <Text style={[type.bodyLg, styles.noteText]}>{item.text}</Text>
          {item.quote ? (
            <Text style={styles.quote} numberOfLines={2}>
              “{item.quote}”
            </Text>
          ) : null}
          <View style={styles.noteMeta}>
            {!courseId && (
              <>
                <Text style={[type.micro, styles.noteMetaText]} numberOfLines={1}>
                  {item.courseTitle}
                </Text>
                <Text style={styles.noteDot}>·</Text>
              </>
            )}
            <Text style={[type.micro, styles.noteMetaText]}>{t('notes.sectionN', { n: item.sectionIndex + 1 })}</Text>
            <Text style={styles.noteDot}>·</Text>
            <Text style={[type.micro, styles.noteMetaText]}>{fmtDate(locale, item.createdAt)}</Text>
            <View style={[styles.noteLabel, { backgroundColor: palette.border }]}>
              <Text style={styles.noteLabelText}>{t(COLOR_LABEL[item.color])}</Text>
            </View>
          </View>
        </View>
        <View style={styles.actions}>
          <TouchableOpacity onPress={() => setEditing(item)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel={t('common.edit')}>
            <Icon name="edit" size={16} color={colors.inkSoft} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => deleteNote(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel={t('common.delete')}>
            <Icon name="trash" size={16} color={colors.inkSoft} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderBookmark = ({ item }: { item: Bookmark }) => (
    <TouchableOpacity
      style={styles.bookmarkCard}
      onPress={() => courseExists(item.courseId) && nav.openPlayer(item.courseId, item.sectionIndex, item.lineIndex)}
      activeOpacity={0.85}
    >
      <View style={styles.bookmarkIconWrap}>
        <Icon name="bookmarkFill" size={20} color={colors.primary} />
      </View>
      <View style={styles.bookmarkBody}>
        <Text style={[type.labelLg, styles.bookmarkLabel]} numberOfLines={2}>
          {item.label}
        </Text>
        <View style={styles.bookmarkMeta}>
          {!courseId && (
            <>
              <Text style={[type.micro, styles.bookmarkMetaText]} numberOfLines={1}>
                {item.courseTitle}
              </Text>
              <Text style={styles.noteDot}>·</Text>
            </>
          )}
          <Text style={[type.micro, styles.bookmarkMetaText]}>{t('notes.sectionN', { n: item.sectionIndex + 1 })}</Text>
          <Text style={styles.noteDot}>·</Text>
          <Text style={[type.micro, styles.bookmarkMetaText]}>{fmtDate(locale, item.createdAt)}</Text>
        </View>
      </View>
      <TouchableOpacity onPress={() => deleteBookmark(item.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityLabel={t('common.delete')}>
        <Icon name="trash" size={16} color={colors.inkSoft} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const empty = (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Icon name={tab === 'notes' ? 'edit' : 'bookmark'} size={28} color={colors.faint} />
      </View>
      <Text style={styles.emptyTitle}>{q ? t('notes.noResults') : tab === 'notes' ? t('notes.emptyNotes') : t('notes.emptyBookmarks')}</Text>
      {!q && <Text style={styles.emptySub}>{tab === 'notes' ? t('notes.emptyNotesSub') : t('notes.emptyBookmarksSub')}</Text>}
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={nav.back} accessibilityLabel={t('common.back')}>
          <Icon name="chevronLeft" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {course ? course.title : t('notes.title')}
        </Text>
        <TouchableOpacity
          style={[styles.backBtn, (tab !== 'notes' || visibleNotes.length === 0) && { opacity: 0.3 }]}
          disabled={tab !== 'notes' || visibleNotes.length === 0}
          onPress={exportNotes}
          accessibilityLabel={t('notes.export')}
        >
          <Icon name="share" size={20} color={colors.ink} />
        </TouchableOpacity>
      </View>

      <View style={styles.tabsRow}>
        {(['notes', 'bookmarks'] as Tab[]).map((k) => {
          const active = k === tab;
          const count = k === 'notes' ? visibleNotes.length : visibleBookmarks.length;
          return (
            <TouchableOpacity key={k} style={[styles.pill, active && styles.pillActive]} onPress={() => setTab(k)}>
              <Text style={[styles.pillText, active && styles.pillTextActive]}>
                {k === 'notes' ? t('notes.notes') : t('notes.bookmarks')} {count}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.searchRow}>
        <Icon name="search" size={16} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder={t('notes.search')}
          placeholderTextColor={colors.faint}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {tab === 'notes' ? (
        <FlatList
          data={visibleNotes}
          keyExtractor={(i) => i.id}
          renderItem={renderNote}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 40 }]}
          ListEmptyComponent={empty}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={visibleBookmarks}
          keyExtractor={(i) => i.id}
          renderItem={renderBookmark}
          contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 40 }]}
          ListEmptyComponent={empty}
          showsVerticalScrollIndicator={false}
        />
      )}

      <SheetModal visible={editing !== null} onClose={() => setEditing(null)}>
        {editing && (
          <NoteInput
            key={editing.id}
            title={t('note.edit')}
            quote={editing.quote}
            initialText={editing.text}
            initialColor={editing.color}
            onCancel={() => setEditing(null)}
            onSave={(text, color) => {
              updateNote(editing.id, { text, color });
              setEditing(null);
            }}
          />
        )}
      </SheetModal>
    </View>
  );
}

const extraStyles = StyleSheet.create({
  quote: { ...type.bodySm, color: colors.muted, fontStyle: 'italic', marginTop: space.xs },
  actions: { gap: space.lg, paddingTop: 2 },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginHorizontal: space.edge,
    marginBottom: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  searchInput: { flex: 1, ...type.body, color: colors.ink, paddingVertical: 6 },
});
const baseStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.edge,
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  headerTitle: {
    ...type.headline,
    color: colors.ink,
  },
  headerPlaceholder: {
    width: 44,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: space.sm,
    paddingHorizontal: space.edge,
    paddingBottom: space.lg,
  },
  pill: {
    flex: 1,
    paddingVertical: space.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    ...type.labelLg,
    color: colors.ink,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    paddingHorizontal: space.edge,
    gap: space.md,
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: radii.lg,
    overflow: 'hidden',
    ...shadow.card,
  },
  noteBar: {
    width: 4,
  },
  noteBody: {
    flex: 1,
    paddingHorizontal: space.lg,
    paddingVertical: space.lg,
    gap: space.sm,
  },
  noteText: {
    color: colors.ink,
  },
  noteMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: space.xs,
  },
  noteMetaText: {
    ...type.micro,
    color: colors.inkSoft,
  },
  noteDot: {
    ...type.micro,
    color: colors.faint,
  },
  noteLabel: {
    paddingHorizontal: space.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    marginLeft: space.xs,
  },
  noteLabelText: {
    ...type.micro,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginRight: space.md,
  },
  bookmarkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.lg,
    gap: space.md,
    ...shadow.card,
  },
  bookmarkIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.hostASoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkBody: {
    flex: 1,
    gap: space.xs,
  },
  bookmarkLabel: {
    color: colors.ink,
  },
  bookmarkMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  bookmarkMetaText: {
    ...type.micro,
    color: colors.muted,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space.xxxl * 2,
    paddingHorizontal: space.xl,
    gap: space.md,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
    ...shadow.card,
  },
  emptyTitle: {
    ...type.headline,
    color: colors.ink,
  },
  emptySub: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
    maxWidth: 280,
  },
});

const styles = { ...baseStyles, ...extraStyles };
