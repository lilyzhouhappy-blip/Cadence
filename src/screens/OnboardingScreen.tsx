import React, { useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
  ViewToken,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Svg, Circle, Polygon, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors, radii, shadow, space, type } from '../theme';
import { Icon, type IconName } from '../components/Icon';
import { LanguageSheet } from '../components/LanguageSheet';
import { LANG_NATIVE, useT, type TKey } from '../i18n';
import { useApp } from '../store/AppContext';

interface Props {
  onComplete: () => void;
  onOpenLegal: (doc: 'privacy' | 'terms') => void;
}

interface Slide {
  id: string;
  title: TKey;
  subtitle: TKey;
  illustration: 'search' | 'hosts' | 'interact' | 'notes';
  accent: string;
  accentSoft: string;
}

const SLIDES: Slide[] = [
  { id: 's1', title: 'onb.s1.title', subtitle: 'onb.s1.body', illustration: 'search', accent: colors.primary, accentSoft: colors.hostASoft },
  { id: 's2', title: 'onb.s2.title', subtitle: 'onb.s2.body', illustration: 'hosts', accent: colors.pink, accentSoft: colors.pinkSoft },
  { id: 's3', title: 'onb.s3.title', subtitle: 'onb.s3.body', illustration: 'interact', accent: colors.purple, accentSoft: colors.purpleSoft },
  { id: 's4', title: 'onb.s4.title', subtitle: 'onb.s4.body', illustration: 'notes', accent: '#5BBF3D', accentSoft: colors.greenSoft },
];

const OVERLAY_ICON: Partial<Record<Slide['illustration'], IconName>> = {
  search: 'search',
  interact: 'sparkle',
  notes: 'bookmarkFill',
};

function Illustration({ kind, accent, accentSoft }: { kind: Slide['illustration']; accent: string; accentSoft: string }) {
  const gradId = `grad-${kind}`;
  const overlay = OVERLAY_ICON[kind];
  return (
    <View style={[styles.illustrationWrap, { backgroundColor: accentSoft }]}>
      <Svg width="220" height="220" viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={accent} stopOpacity="0.9" />
            <Stop offset="100%" stopColor={accent} stopOpacity="0.5" />
          </LinearGradient>
        </Defs>
        <Polygon points="110,30 180,80 150,160 70,160 40,80" fill={`url(#${gradId})`} opacity="0.18" />
        <Polygon points="110,50 165,90 145,150 75,150 55,90" fill={`url(#${gradId})`} opacity="0.28" />
        {kind === 'search' && (
          <>
            <Circle cx="110" cy="110" r="38" fill="none" stroke={accent} strokeWidth="6" />
            <Circle cx="155" cy="155" r="14" fill={accent} opacity="0.3" />
            <Circle cx="65" cy="80" r="9" fill={accent} opacity="0.25" />
          </>
        )}
        {kind === 'hosts' && (
          <>
            <Circle cx="80" cy="105" r="30" fill={colors.primary} opacity="0.85" />
            <Circle cx="140" cy="105" r="30" fill={colors.pink} opacity="0.85" />
            <Polygon points="80,75 110,60 110,90" fill="#FFFFFF" opacity="0.3" />
            <Polygon points="140,75 110,60 110,90" fill="#FFFFFF" opacity="0.3" />
            <Circle cx="110" cy="150" r="10" fill={accent} opacity="0.4" />
          </>
        )}
        {kind === 'interact' && (
          <>
            <Circle cx="110" cy="110" r="42" fill={accent} opacity="0.2" />
            <Circle cx="110" cy="110" r="28" fill={accent} opacity="0.35" />
            <Circle cx="60" cy="70" r="8" fill={colors.pink} opacity="0.5" />
            <Circle cx="165" cy="150" r="10" fill={colors.purple} opacity="0.5" />
            <Circle cx="160" cy="65" r="6" fill={colors.primary} opacity="0.5" />
          </>
        )}
        {kind === 'notes' && (
          <>
            <Polygon points="80,70 140,70 150,90 150,160 70,160 70,90" fill="#FFFFFF" opacity="0.9" />
            <Polygon points="140,70 150,90 140,90" fill={accent} opacity="0.3" />
            <Circle cx="65" cy="155" r="6" fill={colors.pink} opacity="0.6" />
            <Circle cx="155" cy="155" r="6" fill={colors.primary} opacity="0.6" />
          </>
        )}
        <Circle cx="110" cy="110" r="95" fill="none" stroke={accent} strokeWidth="1.5" opacity="0.2" strokeDasharray="4 6" />
      </Svg>
      {overlay ? (
        <View style={styles.svgOverlay} pointerEvents="none">
          <Icon name={overlay} size={36} color={accent} strokeWidth={2.2} />
        </View>
      ) : null}
    </View>
  );
}

export function OnboardingScreen({ onComplete, onOpenLegal }: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t, lang } = useT();
  const { settings, updateSettings } = useApp();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showLang, setShowLang] = useState(false);
  const flatListRef = useRef<FlatList<Slide>>(null);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    if (viewableItems[0]) setActiveIndex(viewableItems[0].index ?? 0);
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  const isLast = activeIndex === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
      return;
    }
    flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.skipRow}>
        <TouchableOpacity style={styles.langChip} onPress={() => setShowLang(true)} accessibilityRole="button">
          <Icon name="globe" size={15} color={colors.ink} />
          <Text style={styles.langChipText}>{LANG_NATIVE[lang]}</Text>
        </TouchableOpacity>
        {!isLast ? (
          <TouchableOpacity
            onPress={() => flatListRef.current?.scrollToIndex({ index: SLIDES.length - 1, animated: true })}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Text style={styles.skipText}>{t('common.skip')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <Illustration kind={item.illustration} accent={item.accent} accentSoft={item.accentSoft} />
            <Text style={[type.title, styles.slideTitle, { color: colors.ink }]}>{t(item.title)}</Text>
            <Text style={[type.bodyLg, styles.slideSubtitle, { color: colors.muted }]}>{t(item.subtitle)}</Text>
          </View>
        )}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
      />

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, i) => (
            <View key={s.id} style={[styles.dot, i === activeIndex && { backgroundColor: colors.primary, width: 24 }]} />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.ctaBtn, isLast && { backgroundColor: colors.primary, borderColor: colors.primary }]}
          onPress={handleNext}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={[type.labelLg, styles.ctaText, isLast && { color: '#FFFFFF' }]}>
            {isLast ? t('onb.agreeStart') : t('common.next')}
          </Text>
          {isLast ? <Icon name="arrowRight" size={18} color="#FFFFFF" /> : null}
        </TouchableOpacity>

        {isLast ? (
          <Text style={styles.legal}>
            {t('onb.legalPrefix')}
            <Text style={styles.legalLink} onPress={() => onOpenLegal('terms')}>
              {t('legal.terms')}
            </Text>
            {t('onb.legalAnd')}
            <Text style={styles.legalLink} onPress={() => onOpenLegal('privacy')}>
              {t('legal.privacy')}
            </Text>
            {t('onb.legalSuffix')}
          </Text>
        ) : null}
      </View>

      <LanguageSheet
        visible={showLang}
        value={settings.uiLanguage}
        onChange={(v) => updateSettings({ uiLanguage: v })}
        onClose={() => setShowLang(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  skipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: space.edge,
    paddingTop: space.md,
  },
  skipText: {
    ...type.label,
    color: colors.muted,
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xxxl,
    paddingVertical: space.xl,
  },
  illustrationWrap: {
    width: 260,
    height: 260,
    borderRadius: 130,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xxxl,
  },
  svgOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitle: {
    textAlign: 'center',
    marginBottom: space.md,
  },
  slideSubtitle: {
    textAlign: 'center',
    lineHeight: 26,
  },
  footer: {
    paddingHorizontal: space.edge,
    paddingTop: space.xl,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    marginBottom: space.xxl,
  },
  dot: {
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: colors.faint,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.line,
    ...shadow.card,
  },
  ctaText: {
    color: colors.ink,
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  langChipText: {
    ...type.label,
    color: colors.ink,
  },
  legal: {
    ...type.bodySm,
    color: colors.muted,
    textAlign: 'center',
    marginTop: space.lg,
  },
  legalLink: {
    color: colors.primary,
    textDecorationLine: 'underline',
  },
});
