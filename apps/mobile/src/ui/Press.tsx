import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme';

const AP = Animated.createAnimatedComponent(Pressable);
// Press = quick scale-down, no bounce. Ripple stays for Android feedback.
export function Press({ style, scale = 0.97, ripple = true, ...p }: PressableProps & { style?: StyleProp<ViewStyle>; scale?: number; ripple?: boolean }) {
  const { c } = useTheme();
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AP
      accessibilityRole="button"
      android_ripple={ripple ? { color: c.line } : undefined}
      onPressIn={() => (s.value = withTiming(scale, { duration: 90 }))}
      onPressOut={() => (s.value = withTiming(1, { duration: 160 }))}
      {...p}
      style={[style, a]}
    />
  );
}
