import { Redirect } from 'expo-router';

import { useAuth } from '@/lib/auth';

/** Entry point: send each role to its home tab. */
export default function Index() {
  const { user } = useAuth();
  return <Redirect href={user?.role === 'host' ? '/dashboard' : '/explore'} />;
}
