import { supabase } from '../lib/supabase';
import { logError } from './logger';

export class RateLimiter {
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async isAllowed(key: string, userId?: string): Promise<boolean> {
    const rateLimitKey = userId ? `${userId}:${key}` : key;
    try {
      const { data, error } = await supabase
        .from('rate_limits')
        .select('count, reset_time')
        .eq('key', rateLimitKey)
        .single();

      if (error || !data) {
        await supabase.from('rate_limits').insert({
          key: rateLimitKey,
          count: 1,
          reset_time: new Date(Date.now() + this.windowMs).toISOString(),
        });
        return true;
      }

      if (new Date() > new Date(data.reset_time)) {
        await supabase
          .from('rate_limits')
          .update({
            count: 1,
            reset_time: new Date(Date.now() + this.windowMs).toISOString(),
          })
          .eq('key', rateLimitKey);
        return true;
      }

      if (data.count >= this.maxRequests) {
        return false;
      }

      await supabase
        .from('rate_limits')
        .update({ count: data.count + 1 })
        .eq('key', rateLimitKey);
      return true;
    } catch (error) {
      logError(error, { context: 'RateLimiter', key: rateLimitKey });
      return false; // Fail-safe
    }
  }
}