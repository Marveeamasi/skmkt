import nodemailer from 'nodemailer';
import { z } from 'zod';
import { withRetry } from '../utils/retry';
import { logError } from '@/utils/logger';

const EmailOptionsSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
});

export const transporter = nodemailer.createTransport({
  service: 'gmail',
  host: 'smtp.gmail.com',
  secure: true,
  port: 465,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASSWORD,
  },
});

export async function sendEmail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<void> {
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