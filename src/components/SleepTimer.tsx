import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { Icon } from './Icon';
import { SLEEP_OPTIONS } from '../data/catalog';
import { useT } from '../i18n';

interface Props {
  value: number;
  onChange: (value: number) => void;
}

export function SleepTimer({ value, onChange }: Props) {
  const { t } = useT();
  const label = (v: number) =>
    v === 0 ? t('sleep.off') : v === -1 ? t('sleep.endOfSection') : t('unit.min', { n: v });
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="clock" size={18} color={colors.primary} />
        <Text style={styles.label}>{t('player.sleepTimer')}</Text>
      </View>
      <View style={styles.options}>
        {SLEEP_OPTIONS.map((v) => {
          const isActive = v === value;
          return (
            <TouchableOpacity
              key={v}
              style={[styles.option, isActive && styles.optionActive]}
              onPress={() => onChange(v)}
            >
              <Text style={[styles.optionText, isActive && styles.optionTextActive]}>
                {label(v)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  label: {
    ...type.label,
    color: colors.muted,
  },
  options: {
    flexDirection: 'row',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  option: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  optionActive: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  optionText: {
    ...type.label,
    color: colors.ink,
  },
  optionTextActive: {
    color: colors.surface,
    fontWeight: '600',
  },
});
