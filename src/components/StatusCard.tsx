import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon } from './Icon';

interface Props {
  kind: 'loading' | 'error';
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  style?: ViewStyle;
}

export function StatusCard({ kind, title, body, actionLabel, onAction, secondaryLabel, onSecondary, style }: Props) {
  return (
    <View style={[styles.card, style]} accessibilityLiveRegion="polite">
      {kind === 'loading' ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View style={styles.errIcon}>
          <Icon name="info" size={22} color={colors.orange} />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {actionLabel && onAction ? (
        <TouchableOpacity style={styles.btn} onPress={onAction} activeOpacity={0.85}>
          <Text style={styles.btnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
      {secondaryLabel && onSecondary ? (
        <TouchableOpacity onPress={onSecondary} style={styles.secondary}>
          <Text style={styles.secondaryText}>{secondaryLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: space.xl,
    alignItems: 'center',
    gap: space.md,
    ...shadow.card,
  },
  errIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.orangeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...type.labelLg, color: colors.ink, textAlign: 'center' },
  body: { ...type.bodySm, color: colors.muted, textAlign: 'center' },
  btn: {
    marginTop: space.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: space.xxl,
    paddingVertical: space.md,
  },
  btnText: { ...type.labelLg, color: '#FFFFFF' },
  secondary: { paddingVertical: space.sm },
  secondaryText: { ...type.label, color: colors.muted },
});
