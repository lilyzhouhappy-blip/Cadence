import React, { useId } from 'react';
import { Svg, Circle, Polygon, Defs, ClipPath, G, LinearGradient, Stop } from 'react-native-svg';

interface Props {
  variant: 'A' | 'B';
  size?: number;
  ring?: boolean;
}

const GEOM = {
  A: {
    gradient: ['#2847FF', '#5B7CFF'],
    ring: '#2847FF',
    sectors: [
      '50,50 97,50 73.5,9.3',
      '50,50 73.5,9.3 26.5,9.3',
      '50,50 26.5,9.3 3,50',
      '50,50 3,50 26.5,90.7',
      '50,50 26.5,90.7 73.5,90.7',
      '50,50 73.5,90.7 97,50',
    ],
    shades: ['#1A36D9', '#4A6AE8', '#2847FF', '#3D5CFF', '#6B8CFF', '#8BA9FF'],
    highlight: { pts: '50,16 74,40 42,45', fill: '#FFFFFF', opacity: 0.3 },
  },
  B: {
    gradient: ['#FD7DD4', '#FFA3E0'],
    ring: '#FD7DD4',
    sectors: [
      '50,50 90.7,26.5 50,3',
      '50,50 50,3 9.3,26.5',
      '50,50 9.3,26.5 9.3,73.5',
      '50,50 9.3,73.5 50,97',
      '50,50 50,97 90.7,73.5',
      '50,50 90.7,73.5 90.7,26.5',
    ],
    shades: ['#E565C1', '#FF8FC9', '#FD7DD4', '#FFA3E0', '#FFB4E8', '#FFC8EF'],
    highlight: { pts: '44,20 70,38 40,46', fill: '#FFFFFF', opacity: 0.25 },
  },
} as const;

export function HostAvatar({ variant, size = 44, ring = true }: Props) {
  const g = GEOM[variant];
  const id = useId().replace(/:/g, '');
  const clip = `clip-${id}`;
  const grad = `grad-${id}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <ClipPath id={clip}>
          <Circle cx="50" cy="50" r="47" />
        </ClipPath>
        <LinearGradient id={grad} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={g.gradient[0]} />
          <Stop offset="100%" stopColor={g.gradient[1]} />
        </LinearGradient>
      </Defs>
      <G clipPath={`url(#${clip})`}>
        <Circle cx="50" cy="50" r="47" fill={`url(#${grad})`} />
        {g.sectors.map((pts, i) => (
          <Polygon key={i} points={pts} fill={g.shades[i % g.shades.length]} opacity={0.8} />
        ))}
        <Polygon points={g.highlight.pts} fill={g.highlight.fill} opacity={g.highlight.opacity} />
      </G>
      {ring && <Circle cx="50" cy="50" r="46" fill="none" stroke={g.ring} strokeWidth="2" opacity={0.8} />}
    </Svg>
  );
}
