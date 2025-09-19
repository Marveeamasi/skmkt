import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { emailToName } from '@/utils/charFormatter';

export async function GET(req: Request) {
   // Step 1: Verify CRON_SECRET
  if (req.headers.get('Authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, email, sub_expiry, sub_type, title')
      .eq('ispremium', true)
      .eq('subbed', true)
      .not('sub_type', 'eq', 'gifted')
      .lt('sub_expiry', new Date().toISOString());

    if (error) {
      console.error('Supabase query error:', error);
      return NextResponse.json({ error: 'Database query failed' }, { status: 500 });
    }

    for (const user of users) {
      // Update user subscription status
      await supabase
        .from('users')
        .update({
          ispremium: false,
          subbed: false,
          payment_status: 'expired',
          sub_type: null,
          sub_expiry: null,
        })
        .eq('id', user.id)
        .eq('ispremium', true)
        .eq('subbed', true);

      // Send email notification
      const emailText = `Dear ${emailToName(user.email)},\n\nYour ${user.sub_type} subscription has expired on ${new Date(user.sub_expiry).toLocaleDateString()}. To continue enjoying premium features, please renew your subscription at ${process.env.NEXT_PUBLIC_APP_URL}/pricing.\n\nBest regards,\nSkwerMkt Team`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h1>Subscription Expiration Notice</h1>
          <p>Dear ${emailToName(user.email)},</p>
          <p>Your <strong>${user.sub_type}</strong> subscription has expired on <strong>${new Date(user.sub_expiry).toLocaleDateString()}</strong>.</p>
          <p>To continue enjoying premium features, please renew your subscription.</p>
          <p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/${user.title}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
              Renew Subscription
            </a>
          </p>
          <p>Best regards,<br>SkwerMkt Team</p>
        </div>
      `;

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/send-email`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: user.email,
            subject: `Your ${user.sub_type} Subscription Has Expired`,
            text: emailText,
            html: emailHtml,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          console.error(`Failed to send email to ${user.email}:`, errorData.error || 'Unknown error');
        }
      } catch (emailError) {
        console.error(`Error sending email to ${user.email}:`, emailError);
      }
    }

    return NextResponse.json({ message: `${users.length} expiries processed` });
  } catch (error) {
    console.error('Cron error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}