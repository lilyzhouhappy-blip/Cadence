import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { PLAYBACK_SPEEDS } from '../data/catalog';
import { useT } from '../i18n';

interface Props {
  speed: number;
  onChange: (speed: number) => void;
}

export function SpeedControl({ speed, onChange }: Props) {
  const { t } = useT();
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{t('player.speed')}</Text>
      <View style={styles.options}>
        {PLAYBACK_SPEEDS.map((s) => {
          const isActive = s === speed;
          return (
            <TouchableOpacity
              key={s}
              style={[styles.option, isActive && styles.optionActive]}
              onPress={() => onChange(s)}
            >
              <Text style={[styles.optionText, isActive && styles.optionTextActive]}>
                {s === 1 ? '1x' : `${s}x`}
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
    backgroundColor: colors.primary,
    borderColor: colors.primary,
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
