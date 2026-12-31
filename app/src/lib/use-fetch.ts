import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { errorMessage } from './api';

/**
 * Loads data with `fn` whenever the screen gains focus or `key` changes.
 * `reload` can be called manually (e.g. pull-to-refresh or after a mutation).
 */
export function useFetch<T>(fn: () => Promise<T>, key: string = '') {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const reqId = useRef(0);

  const run = useCallback(async (asRefresh: boolean) => {
    const id = ++reqId.current;
    if (asRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const result = await fnRef.current();
      if (id === reqId.current) {
        setData(result);
        setError(null);
      }
    } catch (e) {
      if (id === reqId.current) setError(errorMessage(e));
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void run(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [run, key]),
  );

  const reload = useCallback(() => run(true), [run]);

  return { data, error, loading, refreshing, reload, setData };
}
