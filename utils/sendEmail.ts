import { sendEmail as rawSendEmail } from '../lib/nodemailer';
import { withRetry } from './retry';
import { z } from 'zod';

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

export async function sendEmail(options: EmailOptions, useQueue = false): Promise<void> {
  EmailOptionsSchema.parse(options);
// CZ3JUYYUGC88TMKHFK23HM61 :rcvry cd 4 twillo
  return withRetry(() => rawSendEmail(options, useQueue));
}
