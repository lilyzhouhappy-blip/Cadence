import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

interface Props {
  progress: number; // 0..1
  height?: number;
  color?: string;
  trackColor?: string;
  style?: ViewStyle;
  showGlow?: boolean;
}

export function ProgressBar({
  progress,
  height = 6,
  color = colors.primary,
  trackColor = colors.line,
  style,
  showGlow = false,
}: Props) {
  const clamped = Math.min(1, Math.max(0, progress));
  return (
    <View
      style={[
        styles.track,
        { height, backgroundColor: trackColor, borderRadius: height / 2 },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            backgroundColor: color,
            borderRadius: height / 2,
            shadowColor: showGlow ? color : 'transparent',
            shadowOpacity: showGlow ? 0.3 : 0,
            shadowRadius: 8,
            shadowOffset: { width: 0, height: 0 },
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
