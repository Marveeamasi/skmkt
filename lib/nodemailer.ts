import { logError } from '@/utils/logError';
import nodemailer, { Transporter } from 'nodemailer';
import PQueue from 'p-queue';
import { z } from 'zod';

interface SMTPTransportOptions {
  host?: string;
  port?: number;
  secure?: boolean;
}

const EmailOptionsSchema = z.object({
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
});

const transports: Transporter[] = [
  nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASSWORD,
    },
  }),
  nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.ETH_USER,
      pass: process.env.ETH_PASSWORD,
    },
  }),
  nodemailer.createTransport({
    host: 'mail.enthernetservices.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.ETH_USER,
      pass: process.env.ETH_PASSWORD,
    },
  }),
   nodemailer.createTransport({
    host: 'mail.enthernetservices.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASSWORD,
    },
  }),
];

async function tryTransports(
  mailOptions: z.infer<typeof EmailOptionsSchema>
): Promise<void> {
  let lastError: unknown;
  for (const transporter of transports) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        ...mailOptions,
      });
      return;
    } catch (err) {
      lastError = err;
      const options = transporter.options as SMTPTransportOptions;
    logError(err, {
        context: 'EmailTransport',
        transport: {
          host: options.host || 'unknown',
          port: options.port ?? 0,
          secure: options.secure ?? false,
        },
        to: mailOptions.to,
      });
    }
  }
  throw lastError;
}

export const criticalQueue = new PQueue({ concurrency: 1, intervalCap: 1, interval: 5000 });
export const bulkQueue = new PQueue({ concurrency: 2, intervalCap: 5, interval: 60_000 });


export async function sendEmail(
  options: z.infer<typeof EmailOptionsSchema>,
  useQueue = false,
  priority: string,
): Promise<void> {
  EmailOptionsSchema.parse(options);

  const job = async () => {
    await tryTransports(options);
  };

  if (useQueue) {
    const queue = priority === 'critical' ? criticalQueue : bulkQueue;
    await queue.add(() => tryTransports(options));
  } else {
    await job();
  }
}
