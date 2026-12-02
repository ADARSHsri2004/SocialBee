import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Text } from './Text';

export const IconButton = ({ name, onPress, label, color }: { name: IconName; onPress: () => void; label: string; color?: string }) => (
  <Press
    onPress={onPress}
    accessibilityLabel={label}
    scale={0.9}
    style={{
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 24,
    }}
  >
    <Icon name={name} color={color} />
  </Press>
);

export function Header({ title, back, right }: { title?: string; back?: boolean; right?: React.ReactNode }) {
  const { c } = useTheme();
  const r = useRouter();
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: top,
        backgroundColor: c.bg,
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 56 + top,
        paddingHorizontal: 4,
      }}
    >
      {back ? <IconButton name="arrow-left" label="Back" onPress={() => r.back()} /> : <View style={{ width: 12 }} />}
      <Text v="subhead" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Text>
      {right}
    </View>
  );
}
