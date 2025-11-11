import { sendEmail as rawSendEmail } from '../lib/nodemailer';
import { logError } from './logError';
import { withRetry } from './retry';
import { z } from 'zod';

const userEmailCount = new Map<string, number>();
const userEmailTime = new Map<string, number>();

const EmailOptionsSchema = z.object({
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
});

interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(options: EmailOptions, useQueue = false, priority = 'bulk'): Promise<void> {
  const now = Date.now();
  const key = options.to;

  // Reset count every hour
  if (userEmailTime.get(key) && now - userEmailTime.get(key)! > 3600000) {
    userEmailCount.delete(key);
    userEmailTime.delete(key);
  }

  const count = (userEmailCount.get(key) || 0) + 1;
  if (count > 10) {
    logError(new Error('User email limit exceeded'), { to: key, count });
    return; // Silent drop
  }

  userEmailCount.set(key, count);
  userEmailTime.set(key, now);

  EmailOptionsSchema.parse(options);
  return withRetry(() => rawSendEmail(options, useQueue, priority));
}
