import { ActivityIndicator, View } from 'react-native';
import { radius, useTheme } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Text } from './Text';

type Props = {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'tonal' | 'outline' | 'ghost';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  full?: boolean;
};
export function Button({ label, onPress, kind = 'primary', icon, loading, disabled, small, full }: Props) {
  const { c } = useTheme();
  const bg = kind === 'primary' ? c.accent : kind === 'tonal' ? c.accentSoft : 'transparent';
  const fg = kind === 'primary' ? c.onAccent : kind === 'tonal' ? c.accent : c.ink;
  return (
    <Press
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={label}
      style={{
        backgroundColor: bg,
        borderRadius: radius.pill,
        minHeight: small ? 40 : 52,
        paddingHorizontal: small ? 16 : 24,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.45 : 1,
        alignSelf: full ? 'stretch' : 'flex-start',
        borderWidth: kind === 'outline' ? 1 : 0,
        borderColor: c.line,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={18} color={fg} /> : null}
        <Text v="subhead" style={{ color: fg }}>
          {label}
        </Text>
      </View>
    </Press>
  );
}
