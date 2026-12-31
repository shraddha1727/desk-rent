import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button, ErrorBanner, Field, Notice, T } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e = email, p = password) {
    if (!e.trim() || !p) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(e, p);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  function signInDemo(which: 'worker' | 'host') {
    const e = `${which}@demo.com`;
    setEmail(e);
    setPassword('password123');
    void submit(e, 'password123');
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to find or manage workspaces.">
      {error ? <ErrorBanner message={error} /> : null}
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Your password"
        secureTextEntry
        autoComplete="password"
        onSubmitEditing={() => submit()}
      />
      <Button title="Log in" onPress={() => submit()} loading={busy} />
      <Notice
        icon="sparkles"
        message="Demo accounts: worker@demo.com or host@demo.com, password password123. Tap one below to sign in instantly."
      />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button title="Demo worker" variant="secondary" small style={{ flex: 1 }} onPress={() => signInDemo('worker')} disabled={busy} />
        <Button title="Demo host" variant="secondary" small style={{ flex: 1 }} onPress={() => signInDemo('host')} disabled={busy} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 4 }}>
        <T variant="muted">New to Nookwise?</T>
        <Link href="/signup" replace asChild>
          <Pressable>
            <T style={{ color: colors.primary, fontWeight: '700' }}>Create an account</T>
          </Pressable>
        </Link>
      </View>
    </AuthShell>
  );
}
