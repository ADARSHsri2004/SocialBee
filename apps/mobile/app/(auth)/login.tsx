import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { api } from '@/api/api';
import { COLLEGE_DOMAIN } from '@/api/labels';
import { useAuth } from '@/api/auth';
import { Button, Chip, Field, Header, Text } from '@/ui';

// Seeded accounts from `pnpm --filter @socialbee/api db:seed`. Shown in dev builds only.
const demo = [
  ['Student', 'aarav.mehta'],
  ['Club lead', 'ishita'],
  ['Admin', 'registrar'],
] as const;

export default function Login() {
  const { completeAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.login(email.trim(), password);
      await completeAuth();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Header back />
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 8, gap: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text v="title">Welcome back</Text>
          <Text tone="ink2">Log in with your college email.</Text>
        </View>
        <Field
          label="College email"
          value={email}
          onChangeText={(t) => {
            setEmail(t);
            setErr('');
          }}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={(t) => {
            setPassword(t);
            setErr('');
          }}
          secureTextEntry
          autoComplete="current-password"
          error={err}
        />
        <Button full label="Log in" loading={busy} onPress={go} />
        {__DEV__ && (
          <View style={{ gap: 8, marginTop: 12 }}>
            <Text v="label" tone="ink3">
              Dev build · seeded accounts
            </Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {demo.map(([label, handle]) => (
                <Chip
                  key={label}
                  label={label}
                  onPress={() => {
                    setEmail(`${handle}${COLLEGE_DOMAIN}`);
                    setPassword('password123');
                    setErr('');
                  }}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
