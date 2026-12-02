// One accent (lawn green) reserved for things you can act on. Official notices use inverted ink, not a second colour.
export const light = {
  bg: '#F6F7F5',
  surface: '#FFFFFF',
  ink: '#101311',
  ink2: '#555E58',
  ink3: '#848C87',
  line: '#E3E6E2',
  accent: '#0A8A5C',
  onAccent: '#FFFFFF',
  accentSoft: '#E1F2EA',
  notice: '#101311',
  onNotice: '#F6F7F5',
  danger: '#C93B2B',
  field: '#EDEFEB',
};
export const dark: typeof light = {
  bg: '#0B0D0C',
  surface: '#131715',
  ink: '#EEF1EE',
  ink2: '#A3ABA6',
  ink3: '#707873',
  line: '#232824',
  accent: '#3DD598',
  onAccent: '#06130D',
  accentSoft: '#12261D',
  notice: '#EEF1EE',
  onNotice: '#0B0D0C',
  danger: '#FF7A68',
  field: '#1A1F1C',
};
export type Palette = typeof light;

// Event poster grounds: deep, desaturated, always carry off-white type.
export const posterTones = ['#16372C', '#1D2A4A', '#3B2140', '#2E3A17', '#4A2A1C', '#173F47'];

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
} as const;
export const radius = { sm: 8, md: 14, lg: 20, pill: 999 } as const;

export const fonts = {
  display: 'BricolageGrotesque_600SemiBold',
  displayBold: 'BricolageGrotesque_700Bold',
  body: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semi: 'Figtree_600SemiBold',
} as const;

export const type = {
  title: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.6,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 25,
    letterSpacing: -0.3,
  },
  subhead: {
    fontFamily: fonts.semi,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 17 },
  caption: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 16 },
} as const;
export type TypeKey = keyof typeof type;
