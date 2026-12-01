import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { NOTE_COLORS } from '../data/catalog';
import { useT } from '../i18n';
import type { NoteColor } from '../types';

interface Props {
  onSave: (text: string, color: NoteColor) => void;
  onCancel: () => void;
  /** Transcript line the note is attached to. */
  quote?: string;
  initialText?: string;
  initialColor?: NoteColor;
  title?: string;
}

export function NoteInput({ onSave, onCancel, quote, initialText, initialColor, title }: Props) {
  const { t } = useT();
  const [text, setText] = useState(initialText ?? '');
  const [color, setColor] = useState<NoteColor>(initialColor ?? 'yellow');

  const handleSave = () => {
    if (text.trim()) {
      onSave(text.trim(), color);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title ?? t('note.add')}</Text>
      {quote ? (
        <Text style={styles.quote} numberOfLines={3}>
          “{quote}”
        </Text>
      ) : null}
      <TextInput
        style={styles.input}
        placeholder={t('note.placeholder')}
        placeholderTextColor={colors.faint}
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        maxLength={500}
      />
      <View style={styles.colorRow}>
        <Text style={styles.colorLabel}>{t('note.label')}</Text>
        {(Object.keys(NOTE_COLORS) as NoteColor[]).map((key) => {
          const c = NOTE_COLORS[key];
          const isActive = color === key;
          return (
            <TouchableOpacity
              key={key}
              style={[
                styles.colorDot,
                { backgroundColor: c.bg, borderColor: c.border },
                isActive && styles.colorDotActive,
              ]}
              onPress={() => setColor(key)}
            >
              {isActive && <View style={[styles.colorDotInner, { backgroundColor: c.border }]} />}
            </TouchableOpacity>
          );
        })}
      </View>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.cancelText}>{t('common.cancel')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveBtn, !text.trim() && { opacity: 0.5 }]}
          onPress={handleSave}
          disabled={!text.trim()}
        >
          <Text style={styles.saveText}>{t('note.save')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: space.lg,
  },
  quote: {
    ...type.bodySm,
    color: colors.muted,
    fontStyle: 'italic',
    borderLeftWidth: 3,
    borderLeftColor: colors.line,
    paddingLeft: space.md,
  },
  title: {
    ...type.title2,
    color: colors.ink,
  },
  input: {
    ...type.bodyLg,
    color: colors.ink,
    minHeight: 100,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    textAlignVertical: 'top',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  colorLabel: {
    ...type.label,
    color: colors.muted,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotActive: {
    transform: [{ scale: 1.1 }],
  },
  colorDotInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  btnRow: {
    flexDirection: 'row',
    gap: space.md,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  cancelText: {
    ...type.label,
    color: colors.ink,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: space.md,
    alignItems: 'center',
  },
  saveText: {
    ...type.label,
    color: colors.surface,
    fontWeight: '600',
  },
});
