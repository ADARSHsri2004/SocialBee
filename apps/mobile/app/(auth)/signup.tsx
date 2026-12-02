import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SignupInput } from '@socialbee/shared';
import { api } from '@/api/api';
import { COLLEGE_DOMAIN } from '@/api/labels';
import { Button, Field, Header, Text } from '@/ui';

export default function Signup() {
  const r = useRouter();
  const [v, setV] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (t: string) => {
    setV((s) => ({ ...s, [k]: t }));
    setErr((e) => ({ ...e, [k]: '' }));
  };
  const check = (k: keyof typeof v) => () => {
    const res = SignupInput.shape[k].safeParse(v[k]);
    setErr((e) => ({ ...e, [k]: res.success ? '' : res.error.issues[0].message }));
  };
  const submit = async () => {
    const res = SignupInput.safeParse(v);
    if (!res.success) {
      setErr(Object.fromEntries(res.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setBusy(true);
    try {
      await api.signup(res.data);
      r.push({ pathname: '/otp', params: { email: v.email } });
    } catch (e) {
      setErr({ email: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <Header back />
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 8, gap: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 6 }}>
          <Text v="title">Create your account</Text>
          <Text tone="ink2">Use your college email. We’ll send a 6-digit code to confirm it.</Text>
        </View>
        <Field label="Full name" value={v.name} onChangeText={set('name')} onBlur={check('name')} error={err.name} autoComplete="name" textContentType="name" />
        <Field
          label="College email"
          value={v.email}
          onChangeText={set('email')}
          onBlur={check('email')}
          error={err.email}
          placeholder={`you${COLLEGE_DOMAIN}`}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Field
          label="Password"
          value={v.password}
          onChangeText={set('password')}
          onBlur={check('password')}
          error={err.password}
          secureTextEntry
          autoComplete="new-password"
        />
        <Button full label="Send code" loading={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
