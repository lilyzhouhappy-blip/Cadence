import React from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow, space, type } from '../theme';
import { Icon } from '../components/Icon';
import { useT } from '../i18n';
import { getLegalDoc } from '../legal/content';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '../config/env';
import type { Nav } from '../navigation';

interface Props {
  doc: 'privacy' | 'terms' | 'ai';
  nav: Nav;
}

export function LegalScreen({ doc, nav }: Props) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useT();
  const content = getLegalDoc(doc, lang, SUPPORT_EMAIL);
  const onlineUrl = doc === 'privacy' ? PRIVACY_URL : doc === 'terms' ? TERMS_URL : '';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={nav.back} accessibilityLabel={t('common.back')}>
          <Icon name="chevronLeft" size={24} color={colors.ink} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {content.title}
        </Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 40 }]}>
        <Text style={styles.updated}>{t('legal.updated', { date: content.updated })}</Text>
        {content.sections.map((s) => (
          <View key={s.h} style={styles.section}>
            <Text style={styles.h}>{s.h}</Text>
            <Text style={styles.p}>{s.p}</Text>
          </View>
        ))}
        {onlineUrl ? (
          <TouchableOpacity onPress={() => Linking.openURL(onlineUrl).catch(() => {})}>
            <Text style={styles.link}>{t('legal.viewOnline')}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.edge,
    paddingTop: space.md,
    paddingBottom: space.md,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  headerTitle: { ...type.headline, color: colors.ink, flex: 1, textAlign: 'center' },
  content: { paddingHorizontal: space.edge },
  updated: { ...type.micro, color: colors.muted, marginBottom: space.lg },
  section: { marginBottom: space.xl },
  h: { ...type.labelLg, color: colors.ink, marginBottom: space.sm },
  p: { ...type.body, color: colors.inkSoft },
  link: { ...type.label, color: colors.primary, textDecorationLine: 'underline' },
});
