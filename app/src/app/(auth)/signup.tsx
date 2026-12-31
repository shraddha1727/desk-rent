import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AuthShell } from '@/components/auth-shell';
import { Button, ErrorBanner, Field, Segmented, T } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors } from '@/lib/theme';
import type { Role } from '@/lib/types';

export default function SignupScreen() {
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('worker');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim() || !email.trim()) return setError('Name and email are required.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    setError(null);
    try {
      await signup({ name, email, password, role });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Create account" subtitle="Join as a remote worker or list your space as a host.">
      {error ? <ErrorBanner message={error} /> : null}
      <View style={{ gap: 6 }}>
        <T variant="label">I want to</T>
        <Segmented
          value={role}
          onChange={setRole}
          options={[
            { value: 'worker', label: 'Book desks (Worker)' },
            { value: 'host', label: 'List space (Host)' },
          ]}
        />
      </View>
      <Field label="Full name" value={name} onChangeText={setName} placeholder="Asha Rao" autoComplete="name" />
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
        placeholder="At least 6 characters"
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={submit}
      />
      <Button title="Create account" onPress={submit} loading={busy} />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 4 }}>
        <T variant="muted">Already have an account?</T>
        <Link href="/login" replace asChild>
          <Pressable>
            <T style={{ color: colors.primary, fontWeight: '700' }}>Log in</T>
          </Pressable>
        </Link>
      </View>
    </AuthShell>
  );
}
