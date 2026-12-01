import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { SheetModal } from './SheetModal';
import { useT } from '../i18n';

interface Props {
  visible: boolean;
  title: string;
  body?: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** Cross-platform confirmation (Alert.alert is a no-op on web). */
export function ConfirmSheet({ visible, title, body, confirmLabel, destructive, onConfirm, onClose }: Props) {
  const { t } = useT();
  return (
    <SheetModal visible={visible} onClose={onClose}>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      <View style={styles.row}>
        <TouchableOpacity style={styles.cancel} onPress={onClose}>
          <Text style={styles.cancelText}>{t('common.cancel')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.confirm, destructive && { backgroundColor: '#D64545' }]}
          onPress={() => {
            onConfirm();
            onClose();
          }}
        >
          <Text style={styles.confirmText}>{confirmLabel}</Text>
        </TouchableOpacity>
      </View>
    </SheetModal>
  );
}

const styles = StyleSheet.create({
  title: { ...type.title2, color: colors.ink },
  body: { ...type.body, color: colors.muted, marginTop: space.sm },
  row: { flexDirection: 'row', gap: space.md, marginTop: space.xl },
  cancel: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.md,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  cancelText: { ...type.labelLg, color: colors.ink },
  confirm: { flex: 1, alignItems: 'center', paddingVertical: space.md, borderRadius: radii.pill, backgroundColor: colors.primary },
  confirmText: { ...type.labelLg, color: '#FFFFFF' },
});
