import { Platform } from 'react-native';

// Reference design: bright, modern learning app.
// Primary: #2847FF (bold blue)
// Accents: pink #FD7DD4, green #C7FA9A, purple #B5A2FF
// Background: light gray #F6F6F6, surface pure white
// Typography: Instrument Sans (clean, modern sans-serif)

export const colors = {
  bg: '#F6F6F6',
  bgGradientStart: '#FFFFFF',
  bgGradientEnd: '#F0F4FF',

  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',

  ink: '#1A1A1A',
  inkSoft: '#4A4A4A',
  muted: '#8A8A8A',
  faint: '#C4C4C4',
  line: '#E8E8E8',

  primary: '#2847FF',
  primaryLight: '#3D5CFF',
  primaryGlow: 'rgba(40,71,255,0.12)',
  primaryText: '#FFFFFF',

  pink: '#FD7DD4',
  pinkSoft: '#FFE6F5',
  green: '#C7FA9A',
  greenSoft: '#E8FCDA',
  purple: '#B5A2FF',
  purpleSoft: '#F0EDFF',
  orange: '#FF9F43',
  orangeSoft: '#FFF0E0',

  hostA: '#2847FF',
  hostASoft: '#E8EDFF',
  hostB: '#FD7DD4',
  hostBSoft: '#FFE6F5',

  overlay: 'rgba(0,0,0,0.35)',
} as const;

const sysSans = Platform.select({ ios: 'System', android: 'Roboto', default: 'System' });

export const font = {
  display: 'InstrumentSans',
  displaySemi: 'InstrumentSansSemiBold',
  displayBold: 'InstrumentSansBold',
  body: 'InstrumentSans',
  bodyMedium: 'InstrumentSansMedium',
  bodySemi: 'InstrumentSansSemiBold',
  bodyBold: 'InstrumentSansBold',
  fallbackSans: sysSans,
} as const;

export const type = {
  hero: { fontFamily: font.displayBold, fontSize: 44, lineHeight: 52, letterSpacing: -0.8 },
  hero2: { fontFamily: font.displayBold, fontSize: 34, lineHeight: 42, letterSpacing: -0.4 },
  title: { fontFamily: font.displaySemi, fontSize: 28, lineHeight: 36, letterSpacing: -0.2 },
  title2: { fontFamily: font.displaySemi, fontSize: 24, lineHeight: 32 },
  headline: { fontFamily: font.displaySemi, fontSize: 20, lineHeight: 26 },
  bodyLg: { fontFamily: font.body, fontSize: 17, lineHeight: 26 },
  body: { fontFamily: font.body, fontSize: 15.5, lineHeight: 24 },
  bodySm: { fontFamily: font.body, fontSize: 14, lineHeight: 22 },
  label: { fontFamily: font.bodySemi, fontSize: 13, lineHeight: 18, letterSpacing: 0.5 },
  labelLg: { fontFamily: font.bodySemi, fontSize: 15, lineHeight: 20, letterSpacing: 0.3 },
  micro: { fontFamily: font.bodySemi, fontSize: 11, lineHeight: 16, letterSpacing: 0.6 },
  sectionNum: { fontFamily: font.displayBold, fontSize: 16, lineHeight: 20 },
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  edge: 24,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const shadow = {
  card: {
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 4,
  },
  float: {
    shadowColor: '#1A1A1A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 8,
  },
  glow: {
    shadowColor: '#2847FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 30,
    elevation: 4,
  },
} as const;
