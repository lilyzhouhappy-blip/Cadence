import React, { useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radii, space, type } from '../theme';
import { Icon, IconName } from './Icon';

type Tone = 'primary' | 'pink' | 'green' | 'purple';

const TONE: Record<Tone, { fg: string; bg: string; glow: string }> = {
  primary: { fg: colors.primary, bg: colors.primaryGlow, glow: colors.primaryGlow },
  pink: { fg: colors.pink, bg: colors.pinkSoft, glow: 'rgba(253,125,212,0.1)' },
  green: { fg: colors.green, bg: colors.greenSoft, glow: 'rgba(199,250,154,0.1)' },
  purple: { fg: colors.purple, bg: colors.purpleSoft, glow: 'rgba(181,162,255,0.1)' },
};

interface Props {
  icon: IconName;
  label: string;
  sub?: string;
  tone?: Tone;
  active?: boolean;
  badge?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export function InteractionButton({
  icon,
  label,
  sub,
  tone = 'primary',
  active,
  badge,
  onPress,
  style,
}: Props) {
  const t = TONE[tone];
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.92, useNativeDriver: true, friction: 8 }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6 }).start();

  return (
    <Pressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      style={style}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!active }}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: active ? t.fg : colors.surface,
            borderColor: active ? t.fg : colors.line,
            transform: [{ scale }],
          },
        ]}
      >
        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: active ? 'rgba(255,255,255,0.2)' : t.bg,
              shadowColor: active ? t.fg : 'transparent',
              shadowOpacity: active ? 0.3 : 0,
              shadowRadius: 12,
            },
          ]}
        >
          <Icon name={icon} size={22} color={active ? colors.surface : t.fg} strokeWidth={1.8} />
          {badge ? (
            <View style={[styles.badge, { backgroundColor: '#2847FF' }]} />
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.label, { color: active ? colors.surface : colors.ink }]}
        >
          {label}
        </Text>
        {sub ? (
          <Text
            numberOfLines={1}
            style={[styles.sub, { color: active ? 'rgba(255,255,255,0.8)' : colors.muted }]}
          >
            {sub}
          </Text>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.md,
    paddingHorizontal: 4,
    borderRadius: radii.lg,
    borderWidth: 1.5,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  label: {
    ...type.label,
    fontSize: 12,
    letterSpacing: 0,
  },
  sub: {
    ...type.micro,
    marginTop: 2,
  },
});
