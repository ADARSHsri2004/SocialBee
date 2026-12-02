import { View } from 'react-native';
import { posterTones, radius } from '@/theme';
import { Text } from './Text';

// Authored event poster: tone field + oversized day numeral. Stands in for photography.
export function Cover({ tone, date, height = 150, round = true }: { tone: number; date: Date; height?: number; round?: boolean }) {
  return (
    <View
      style={{
        height,
        backgroundColor: posterTones[tone % posterTones.length],
        borderRadius: round ? radius.md : 0,
        padding: 16,
        justifyContent: 'flex-end',
        overflow: 'hidden',
      }}
    >
      <Text
        style={{
          position: 'absolute',
          right: 8,
          top: -18,
          fontFamily: 'BricolageGrotesque_700Bold',
          fontSize: height * 0.95,
          lineHeight: height * 1.05,
          letterSpacing: -6,
          color: 'rgba(243,245,242,0.12)',
        }}
      >
        {date.getDate()}
      </Text>
      <Text v="label" style={{ color: 'rgba(243,245,242,0.8)' }}>
        {date.toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' })}
      </Text>
    </View>
  );
}
