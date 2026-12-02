import { useRef, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api } from '@/api/api';
import { useAuth } from '@/api/auth';
import { Button, Header, Press, Text } from '@/ui';
import { fonts, radius, useTheme } from '@/theme';

export default function Otp() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const { c } = useTheme();
  const { completeAuth } = useAuth();
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const verify = async (value: string) => {
    setBusy(true);
    setErr('');
    try {
      await api.verifyOtp(email, value);
      await completeAuth();
    } catch (e) {
      setErr((e as Error).message);
      setCode('');
    } finally {
      setBusy(false);
    }
  };
  const change = (t: string) => {
    const d = t.replace(/\D/g, '').slice(0, 6);
    setCode(d);
    setErr('');
    if (d.length === 6) verify(d);
  };
  return (
    <View style={{ flex: 1 }}>
      <Header back />
      <View style={{ padding: 24, paddingTop: 8, gap: 24 }}>
        <View style={{ gap: 6 }}>
          <Text v="title">Check your email</Text>
          <Text tone="ink2">We sent a 6-digit code to {email}. It expires in 10 minutes.</Text>
        </View>
        <Press
          ripple={false}
          scale={1}
          onPress={() => ref.current?.focus()}
          accessibilityLabel="Enter the 6-digit code"
          style={{ flexDirection: 'row', gap: 10 }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 58,
                borderRadius: radius.md,
                backgroundColor: c.surface,
                borderWidth: 1.5,
                borderColor: err ? c.danger : i === code.length ? c.accent : c.line,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontFamily: fonts.display, fontSize: 24 }}>{code[i] ?? ''}</Text>
            </View>
          ))}
        </Press>
        <TextInput
          ref={ref}
          autoFocus
          value={code}
          onChangeText={change}
          keyboardType="number-pad"
          maxLength={6}
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
        />
        {err ? (
          <Text v="small" tone="danger">
            {err}
          </Text>
        ) : __DEV__ ? (
          <Text v="caption" tone="ink3">
            Dev build: open Mailpit (localhost:8025) to read the code.
          </Text>
        ) : null}
        <Button full loading={busy} disabled={code.length < 6} label="Confirm" onPress={() => verify(code)} />
      </View>
    </View>
  );
}
