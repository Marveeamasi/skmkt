import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { sendEmail } from '@/utils/sendEmail';

const EmailSchema = z.object({
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
  html: z.string().optional(),
  priority: z.string(),
});

export async function POST(request: NextRequest) {
  let body: z.infer<typeof EmailSchema> | null = null;
  try {
    body = await request.json();
    const { to, subject, text, html, priority } = EmailSchema.parse(body);

    await sendEmail({ to, subject, text, html }, true, priority);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error in send-email route:', error, {body});
    return NextResponse.json(
      { error: 'Failed to send email' },
      { status: 500 }
    );
  }
}