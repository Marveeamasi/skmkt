import PQueue from 'p-queue';
import { supabase } from '../lib/supabase';
import { rateLimitThis } from './rateLimitThis';

// Initialize p-queue with concurrency of 1 and interval cap to limit DB writes
const logQueue = new PQueue({
  concurrency: 1,
  interval: 1000, // 1 second
  intervalCap: 10, // Max 10 logs per second
});

// Define a safe error shape
interface AppError {
  message?: string;
  stack?: string;
  type?: string;
  [key: string]: unknown;
}

// Type guard for checking if value is an error-like object
function isAppError(error: unknown): error is AppError {
  return typeof error === 'object' && error !== null;
}

// Define user-caused errors to skip
const userCausedErrors = [
  'your nework is poor right now',
  'Invalid',
  'Rate limit exceeded',
  'rate_limit',
  'NetworkError',
  'Failed to fetch',
  'connection refused',
  'timeout',
  'ENOTFOUND',
  'ECONNRESET',
  '406 (Not Acceptable)',
  'JSON object requested, multiple (or no) rows returned',
  'issues with share'
];

// Type for log context
interface LogContext {
  [key: string]: unknown;
}

function isRelevantError(error: unknown): boolean {
  if (!error) return false;

  let message = '';
  let type = '';

  if (typeof error === 'string') {
    message = error.toLowerCase();
  } else if (error instanceof Error) {
    message = error.message.toLowerCase();
  } else if (typeof error === 'object' && error !== null) {
    const maybeErr = error as { message?: string; type?: string };
    message = maybeErr.message?.toLowerCase() ?? '';
    type = maybeErr.type ?? '';
  }

  return !userCausedErrors.some(
    (err) => type === err || message.toLowerCase().includes(err.toLowerCase())
  );
}

// Log error to Supabase
async function logToDatabase(
  message: string,
  context?: LogContext,
  stack?: string
): Promise<void> {
  try {
    await supabase.from('logs').insert({
      message,
      context: context || {},
      stack: stack || '',
      created_at: new Date().toISOString(),
    });
  } catch (dbError) {
    // Fallback to console.error if DB fails, but don't queue to avoid infinite loop
    console.error('Failed to log to database:', dbError, { message, context, stack });
  }
}

// Main logError function
export function logError(error: unknown, context?: LogContext): void {
  const key = context ? JSON.stringify(context) : 'default';
rateLimitThis(1, 30000, key);

  // Skip if error is not relevant
  if (!isRelevantError(error)) return;

  const message = isAppError(error) && error.message ? error.message : 'Unknown error';
  const stack = isAppError(error) && error.stack ? error.stack : '';

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error(message, { context, stack });
    return;
  }

  // Queue log for database in production
  logQueue.add(() => logToDatabase(message, context, stack));
}