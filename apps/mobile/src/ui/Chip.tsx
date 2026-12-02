import { radius, useTheme } from '@/theme';
import { Press } from './Press';
import { Text } from './Text';

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityState={{ selected: !!on }}
      scale={0.95}
      style={{
        minHeight: 36,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        justifyContent: 'center',
        backgroundColor: on ? c.ink : 'transparent',
        borderWidth: 1,
        borderColor: on ? c.ink : c.line,
      }}
    >
      <Text v="label" style={{ color: on ? c.bg : c.ink2 }}>
        {label}
      </Text>
    </Press>
  );
}
