import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { logError } from '../utils/logger';

export function useUserPresence(userId: string | null | undefined): boolean | null {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);

  useEffect(() => {
    if (!userId) {
      setIsOnline(null);
      return;
    }

    const channel = supabase.channel('presence-channel');

    channel
      .on('presence', { event: 'sync' }, () => {
        try {
          const state = channel.presenceState();
          const isUserOnline = Object.keys(state).includes(userId);
          setIsOnline(isUserOnline);
        } catch (error) {
          logError(error, { context: 'useUserPresence sync', userId });
        }
      })
      .on('presence', { event: 'join' }, ({ key }) => {
        if (key === userId) {
          setIsOnline(true);
        }
      })
      .on('presence', { event: 'leave' }, ({ key }) => {
        if (key === userId) {
          setIsOnline(false);
        }
      })
      .subscribe(async (status, err) => {
        if (status !== 'SUBSCRIBED') {
          logError(err || new Error('Subscription failed'), { context: 'useUserPresence subscription', userId });
        }
      });

    return () => {
      channel.unsubscribe();
    };
  }, [userId]);

  return isOnline;
}