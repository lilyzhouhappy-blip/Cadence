import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { Icon } from './Icon';
import { SheetModal } from './SheetModal';
import { LANG_NATIVE, useT } from '../i18n';
import { LANGS, type Lang } from '../types';

interface Props {
  visible: boolean;
  value: Lang | 'system';
  onChange: (v: Lang | 'system') => void;
  onClose: () => void;
  /** Hide the "follow system" option (e.g. for course language). */
  allowSystem?: boolean;
  title?: string;
}

export function LanguageSheet({ visible, value, onChange, onClose, allowSystem = true, title }: Props) {
  const { t } = useT();
  const options: (Lang | 'system')[] = allowSystem ? ['system', ...LANGS] : LANGS;
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title ?? t('settings.language')}</Text>
      <View style={styles.list}>
        {options.map((o) => {
          const active = o === value;
          return (
            <TouchableOpacity
              key={o}
              style={[styles.row, active && styles.rowActive]}
              onPress={() => {
                onChange(o);
                onClose();
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.rowText, active && styles.rowTextActive]}>
                {o === 'system' ? t('settings.followSystem') : LANG_NATIVE[o]}
              </Text>
              {active ? <Icon name="check" size={18} color={colors.primary} /> : null}
            </TouchableOpacity>
          );
        })}
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { ...type.title2, color: colors.ink, marginBottom: space.lg },
  list: { gap: space.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.md + 2,
    borderRadius: radii.md,
    backgroundColor: colors.bg,
  },
  rowActive: { backgroundColor: colors.hostASoft },
  rowText: { ...type.bodyLg, color: colors.ink },
  rowTextActive: { color: colors.primary, fontFamily: 'InstrumentSansSemiBold' },
});
