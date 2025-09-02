import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendEmail } from '@/utils/sendEmail';
import { logError } from '@/utils/logger';

const EmailSchema = z.object({
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
});

export async function POST(request: NextRequest) {
  let body: z.infer<typeof EmailSchema> | null = null;
  try {
    body = await request.json();
    const { to, subject, text, html } = EmailSchema.parse(body);

    await sendEmail({ to, subject, text, html });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    logError(error, { context: 'send-email API', requestBody: body });
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}