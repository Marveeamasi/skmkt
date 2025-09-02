import { useEffect } from 'react';
import useSWR, { SWRConfiguration } from 'swr';
import { supabase } from '../lib/supabase';
import { withRetry } from '../utils/retry';
import { RateLimiter } from '../utils/rateLimiter';
import { logError } from '../utils/logger';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

const rateLimiter = new RateLimiter(100, 60 * 1000);

export interface QueryError {
  message: string;
  type: 'rate_limit' | 'network' | 'server';
}

const fetcher = async <T>(query: () => Promise<T>, key: string): Promise<T> => {
  if (!rateLimiter.isAllowed(key)) {
    throw { message: 'Rate limit exceeded', type: 'rate_limit' } as QueryError;
  }
  try {
    return await withRetry(query);
  } catch (error) {
    logError(error, { context: `Fetcher: ${key}` });
    throw error;
  }
};

export function useSupabaseQuery<T>(
  key: string,
  query: () => Promise<T>,
  options?: SWRConfiguration & {
    enabled?: boolean;
    subscription?: {
      table: string;
      event: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
      filter?: string;
    };
  }
) {
  const { data, error, mutate } = useSWR<T, QueryError>(
    options?.enabled === false ? null : key,
    () => fetcher(query, key),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 2000,
      ...options,
    }
  );

  useEffect(() => {
    if (options?.subscription) {
      const { table, event, filter } = options.subscription;
      const channel = supabase
        .channel(`realtime:${table}`)
        .on(
          'postgres_changes' as any, // TypeScript workaround for strict typing
          { event, schema: 'public', table, filter },
          (_payload: RealtimePostgresChangesPayload<any>) => mutate()
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [key, options?.subscription, mutate]);

  return { data, error, mutate };
}