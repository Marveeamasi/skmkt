import { supabase } from '../lib/supabase';

export async function logError(error: unknown, context?: Record<string, any>) {
  try {
    await supabase.from('logs').insert({
      error: error instanceof Error ? error.message : String(error),
      context,
    });
  } catch (logError) {
    console.error('Failed to log error:', logError);
  }
}