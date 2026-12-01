import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon } from './Icon';
import { categoryOf } from '../data/catalog';
import { fmtMinutes, useT, type TKey } from '../i18n';
import {
  courseCompleted,
  courseDownloaded,
  courseDurationMin,
  courseProgress,
  type Course,
} from '../types';

interface Props {
  course: Course;
  onPress?: () => void;
  onLongPress?: () => void;
  onMore?: () => void;
  variant?: 'horizontal' | 'vertical';
  style?: ViewStyle;
}

export function CourseCard({ course, onPress, onLongPress, onMore, variant = 'horizontal', style }: Props) {
  const { t } = useT();
  const cat = categoryOf(course.category);
  const progress = courseProgress(course);
  const completed = courseCompleted(course);
  const downloaded = courseDownloaded(course);
  const duration = fmtMinutes(t, courseDurationMin(course));
  const meta = `${t(`cat.${cat.id}` as TKey)} · ${t('course.sectionsCount', { n: course.sections.length })}`;

  if (variant === 'vertical') {
    return (
      <TouchableOpacity
        style={[styles.vertical, { backgroundColor: `${cat.color}26` }, style]}
        onPress={onPress}
        onLongPress={onLongPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={course.title}
      >
        <View style={styles.verticalTop}>
          <View style={[styles.verticalIcon, { backgroundColor: cat.color }]}>
            <Icon name={cat.icon} size={24} color={colors.ink} />
          </View>
          {completed && (
            <View style={styles.verticalDone}>
              <Icon name="check" size={14} color="#FFFFFF" />
            </View>
          )}
        </View>
        <Text style={styles.verticalTitle} numberOfLines={2}>{course.title}</Text>
        <Text style={styles.verticalDesc} numberOfLines={1}>{meta}</Text>
        <View style={styles.verticalFooter}>
          <Text style={styles.verticalDuration}>{duration}</Text>
          {course.favorite ? <Icon name="starFill" size={14} color={colors.primary} /> : null}
        </View>
        {progress > 0 && !completed && (
          <View style={styles.verticalProgressWrap}>
            <View style={styles.verticalProgressTrack}>
              <View style={[styles.verticalProgressFill, { width: `${progress * 100}%` }]} />
            </View>
            <Text style={styles.verticalProgressText}>{Math.round(progress * 100)}%</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.horizontal, style]}
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={course.title}
    >
      <View style={[styles.horizontalIcon, { backgroundColor: cat.color }]}>
        <Icon name={cat.icon} size={28} color={colors.ink} />
        {completed && (
          <View style={styles.horizontalDone}>
            <Icon name="check" size={12} color="#FFFFFF" />
          </View>
        )}
      </View>
      <View style={styles.horizontalContent}>
        <View style={styles.titleRow}>
          {course.favorite ? <Icon name="starFill" size={13} color={colors.primary} /> : null}
          <Text style={styles.horizontalTitle} numberOfLines={1}>{course.title}</Text>
        </View>
        <Text style={styles.horizontalDesc} numberOfLines={1}>{course.summary || course.topic}</Text>
        <View style={styles.horizontalMeta}>
          <Text style={styles.horizontalMetaText}>{meta}</Text>
          <Text style={styles.horizontalMetaDot}>·</Text>
          <Text style={styles.horizontalMetaText}>{duration}</Text>
          {downloaded ? (
            <>
              <Text style={styles.horizontalMetaDot}>·</Text>
              <Icon name="download" size={12} color={colors.muted} />
            </>
          ) : null}
        </View>
        {progress > 0 && (
          <View style={styles.horizontalProgress}>
            <View style={styles.horizontalProgressTrack}>
              <View style={[styles.horizontalProgressFill, { width: `${progress * 100}%` }]} />
            </View>
            <Text style={styles.horizontalProgressText}>
              {completed ? t('course.completed') : t('course.percentDone', { n: Math.round(progress * 100) })}
            </Text>
          </View>
        )}
      </View>
      {onMore ? (
        <TouchableOpacity
          style={styles.moreBtn}
          onPress={onMore}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel={t('common.more')}
        >
          <Icon name="more" size={18} color={colors.muted} />
        </TouchableOpacity>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  moreBtn: {
    paddingHorizontal: 4,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  // Horizontal
  horizontal: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.lg,
    gap: space.md,
    ...shadow.card,
  },
  horizontalIcon: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  horizontalDone: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
  },
  horizontalContent: {
    flex: 1,
    gap: 4,
  },
  horizontalTitle: {
    ...type.labelLg,
    color: colors.ink,
  },
  horizontalDesc: {
    ...type.bodySm,
    color: colors.muted,
  },
  horizontalMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  horizontalMetaText: {
    ...type.micro,
    color: colors.muted,
  },
  horizontalMetaDot: {
    ...type.micro,
    color: colors.faint,
  },
  horizontalProgress: {
    marginTop: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  horizontalProgressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: colors.line,
    borderRadius: 2,
    overflow: 'hidden',
  },
  horizontalProgressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  horizontalProgressText: {
    ...type.micro,
    color: colors.primary,
    fontWeight: '600',
  },
  bookmarkBadge: {
    position: 'absolute',
    top: space.md,
    right: space.md,
  },

  // Vertical
  vertical: {
    width: 160,
    borderRadius: radii.lg,
    padding: space.md,
    gap: space.sm,
  },
  verticalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  verticalIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalDone: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalTitle: {
    ...type.labelLg,
    color: colors.ink,
    minHeight: 40,
  },
  verticalDesc: {
    ...type.micro,
    color: colors.muted,
  },
  verticalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verticalDuration: {
    ...type.micro,
    color: colors.muted,
  },
  verticalRating: {
    ...type.micro,
    color: colors.orange,
    fontWeight: '600',
  },
  verticalProgressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  verticalProgressTrack: {
    flex: 1,
    height: 4,
    backgroundColor: colors.line,
    borderRadius: 2,
    overflow: 'hidden',
  },
  verticalProgressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  verticalProgressText: {
    ...type.micro,
    color: colors.primary,
    fontWeight: '600',
  },

  // Compact
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    gap: space.md,
  },
  compactIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactContent: {
    flex: 1,
  },
  compactTitle: {
    ...type.label,
    color: colors.ink,
  },
  compactMeta: {
    ...type.micro,
    color: colors.muted,
    marginTop: 2,
  },
  doneBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
