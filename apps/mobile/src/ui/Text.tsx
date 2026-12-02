import { Text as RNText, type TextProps } from 'react-native';
import { type TypeKey, type Palette, type as scale, useTheme } from '@/theme';

type Props = TextProps & { v?: TypeKey; tone?: keyof Pick<Palette, 'ink' | 'ink2' | 'ink3' | 'accent' | 'danger' | 'onAccent' | 'onNotice'> };
export function Text({ v = 'body', tone = 'ink', style, ...p }: Props) {
  const { c } = useTheme();
  return <RNText {...p} style={[scale[v], { color: c[tone] }, style]} />;
}
