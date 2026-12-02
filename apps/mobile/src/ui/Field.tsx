import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { fonts, radius, useTheme } from '@/theme';
import { Text } from './Text';

// Visible label always; error clears as soon as the value changes; validates on blur.
export function Field({ label, error, ...p }: TextInputProps & { label: string; error?: string | null }) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text v="label" tone="ink2">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.ink3}
        selectionColor={c.accent}
        cursorColor={c.accent}
        {...p}
        onFocus={(e) => {
          setFocus(true);
          p.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocus(false);
          p.onBlur?.(e);
        }}
        style={[
          {
            minHeight: 52,
            borderRadius: radius.md,
            paddingHorizontal: 16,
            fontFamily: fonts.body,
            fontSize: 16,
            color: c.ink,
            backgroundColor: c.surface,
            borderWidth: 1.5,
            borderColor: error ? c.danger : focus ? c.accent : c.line,
          },
          p.style,
        ]}
      />
      {error ? (
        <Text v="caption" tone="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
