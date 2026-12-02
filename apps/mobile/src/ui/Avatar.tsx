import { View } from 'react-native';
import { posterTones, radius } from '@/theme';
import { Text } from './Text';

export const toneOf = (id: string) => posterTones[[...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % posterTones.length];
const initials = (n: string) =>
  n
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

// Monogram: person = circle, club = rounded square. No stock faces.
export function Avatar({ id, name, size = 40, club }: { id: string; name: string; size?: number; club?: boolean }) {
  return (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: club ? size * 0.3 : radius.pill,
        backgroundColor: toneOf(id),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text v="label" style={{ color: '#F3F5F2', fontSize: size * 0.36, lineHeight: size * 0.42 }}>
        {initials(name)}
      </Text>
    </View>
  );
}
