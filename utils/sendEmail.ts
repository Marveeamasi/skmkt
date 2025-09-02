import { transporter } from '../lib/nodemailer';
import { z } from 'zod';
import { withRetry } from './retry';
import { logError } from './logger';

const EmailOptionsSchema = z.object({
  to: z.string().email(),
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

export async function sendEmail(options: EmailOptions): Promise<void> {
  try {
    EmailOptionsSchema.parse(options);
    await withRetry(() =>
      transporter.sendMail({
        from: process.env.SMTP_FROM,
        ...options,
      })
    );
  } catch (error) {
    logError(error, { context: 'sendEmail', options });
    throw new Error('Failed to send email');
  }
}