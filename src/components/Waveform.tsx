import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, ViewStyle } from 'react-native';

// A compact "now playing" waveform. Five bars scale from center on a loop,
// staggered so it never looks mechanical. useNativeDriver for smoothness.
interface Props {
  active?: boolean;
  color?: string;
  height?: number;
  style?: ViewStyle;
}

const DURATIONS = [460, 620, 380, 540, 420];
const REST = 0.32;

export function Waveform({ active = true, color = '#1B1A16', height = 26, style }: Props) {
  const vals = useRef(DURATIONS.map(() => new Animated.Value(REST))).current;

  useEffect(() => {
    if (!active) {
      vals.forEach((v) => v.stopAnimation(() => v.setValue(REST)));
      return;
    }
    const loops = vals.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: DURATIONS[i], useNativeDriver: true }),
          Animated.timing(v, { toValue: REST, duration: DURATIONS[i] * 1.15, useNativeDriver: true }),
        ]),
      ),
    );
    const timers = loops.map((l, i) => setTimeout(() => l.start(), i * 110));
    return () => {
      timers.forEach(clearTimeout);
      loops.forEach((l) => l.stop());
    };
  }, [active, vals]);

  return (
    <View style={[styles.row, { height }, style]}>
      {vals.map((v, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            { backgroundColor: color, height, transform: [{ scaleY: v }] },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bar: {
    width: 3.5,
    borderRadius: 2,
  },
});
