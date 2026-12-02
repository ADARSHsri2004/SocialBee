import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, useTheme } from '@/theme';

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const { c } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} accessibilityLabel="Close" />
      <View
        style={{
          backgroundColor: c.surface,
          borderTopLeftRadius: radius.lg + 4,
          borderTopRightRadius: radius.lg + 4,
          padding: 20,
          paddingBottom: 20 + bottom,
          gap: 4,
        }}
      >
        <View
          style={{
            alignSelf: 'center',
            width: 36,
            height: 4,
            borderRadius: 2,
            backgroundColor: c.line,
            marginBottom: 12,
          }}
        />
        {children}
      </View>
    </Modal>
  );
}
