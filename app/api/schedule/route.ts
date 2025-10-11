// api/schedule/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { emailToName } from '@/utils/charFormatter';
import { callAlgorithm } from '@/utils/callAlgorithm';

// [REPLACED]: Original had no async keyword on GET handler; added for async/await compatibility
export async function GET(req: Request) {
  // [UNCHANGED]: Verify CRON_SECRET
  if (req.headers.get('Authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // [UNCHANGED]: Fetch expired premium users
    const { data: expiredUsers, error: usersError } = await supabase
      .from('users')
      // [REPLACED]: Removed 'title' from select since it's not used in email anymore
      .select('id, email, sub_expiry, sub_type')
      .eq('ispremium', true)
      .eq('subbed', true)
      .not('sub_type', 'eq', 'gifted')
      .lt('sub_expiry', new Date().toISOString());

    // [UNCHANGED]: Handle users query error
    if (usersError) {
      console.error('Supabase query error for users:', usersError);
      return NextResponse.json({ error: 'Database query failed for users' }, { status: 500 });
    }

    // [ADDED]: Counter for processed expiries to track successful updates
    let processedExpiries = 0;
    for (const user of expiredUsers || []) {
      // [UNCHANGED]: Update user subscription status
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

      // [REPLACED]: Modified email content; removed 'title' usage in link
      const emailText = `Dear ${emailToName(user.email)},\n\nYour ${user.sub_type} subscription has expired on ${new Date(user.sub_expiry).toLocaleDateString()}. To continue enjoying premium features, please renew your subscription at ${process.env.NEXT_PUBLIC_APP_URL}/pricing.\n\nBest regards,\nSkwerMkt Team`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h1>Subscription Expiration Notice</h1>
          <p>Dear ${emailToName(user.email)},</p>
          <p>Your <strong>${user.sub_type}</strong> subscription has expired on <strong>${new Date(user.sub_expiry).toLocaleDateString()}</strong>.</p>
          <p>To continue enjoying premium features, please renew your subscription.</p>
          <p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/pricing" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
              Renew Subscription
            </a>
          </p>
          <p>Best regards,<br>SkwerMkt Team</p>
        </div>
      `;

      // [UNCHANGED]: Send email notification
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
      // [ADDED]: Increment counter after processing each user
      processedExpiries++;
    }

    // [ADDED]: Fetch and process overdue open events
    const { data: openEvents, error: eventsError } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'open')
      .lt('close_date', new Date().toISOString());

    // [ADDED]: Handle events query error
    if (eventsError) {
      console.error('Supabase query error for events:', eventsError);
      return NextResponse.json({ error: 'Database query failed for events' }, { status: 500 });
    }

    // [ADDED]: Counter for processed events
    let processedEvents = 0;
    // [ADDED]: Process each overdue open event
    for (const event of openEvents || []) {
      try {
        // [ADDED]: Close the event by updating status
        await supabase
          .from('events')
          .update({ status: 'closed' })
          .eq('id', event.id)
          .eq('status', 'open');

        // [ADDED]: Call algorithm to select winners
        const winners = await callAlgorithm(event.id);
        if (!winners || winners.length === 0) {
          console.error('No winners selected for event:', event.id);
          continue;
        }

        // [ADDED]: Update contributors with is_earner status
        const contributorIds = winners.map((w: { contributor_id: string }) => w.contributor_id);
        await supabase
          .from('contributors')
          .update({ is_earner: true })
          .in('id', contributorIds);

        // [ADDED]: Send emails to winners
        for (const winner of winners) {
          const { data: contributor } = await supabase
            .from('contributors')
            .select('email, contribution_amount, offer_price, item_name')
            .eq('id', winner.contributor_id)
            .single();

          if (!contributor) {
            console.error('Contributor not found for winner:', winner.contributor_id);
            continue;
          }

          // [ADDED]: Calculate payment split and determine currency
          const earnerAmount = Math.round(contributor.offer_price * 0.72);
          const vendorAmount = Math.round(contributor.offer_price * 0.28);
          const currency = contributor.email.endsWith('.ng') || contributor.email.includes('@n') ? '₦' : '$';

          // [ADDED]: Email content for winners
          const emailText = `Congratulations ${emailToName(contributor.email)}!\n\nYou have been selected as an earner in our Community Round!\n\nYour contribution of ${currency}${contributor.contribution_amount} towards "${contributor.item_name}" has earned you ${currency}${earnerAmount}.\n\nPayment Details:\n• You will receive: ${currency}${earnerAmount} (72% of offer value)\n• Vendor will receive: ${currency}${vendorAmount} (28% of offer value)\n\nThis distribution ensures vendors are rewarded for their offers while you receive the majority of the value for your support.\n\nTo receive your earnings, please reply to this email with your preferred payment details:\n${currency === '₦' ? '• Bank Name\n• Account Number\n• Account Name' : '• PayPal Email or Bank Details'}\n\nWe process payments within 24-48 hours of receiving your details.\n\nPlease share your success story in our Community Stories section to inspire others!\n\nBest regards,\nSkwerMkt Team`;
          const emailHtml = `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h1>Congratulations! 🎉 You Earned!</h1>
              <p>Dear ${emailToName(contributor.email)},</p>
              <p>You have been selected as a earner in our Community Event for the day</p>
              <p>Your contribution of <strong>${currency}${contributor.contribution_amount}</strong> towards "<strong>${contributor.item_name}</strong>" has earned you <strong>${currency}${earnerAmount}</strong>!</p>
              <h3>Payment Distribution:</h3>
              <ul>
                <li><strong>You will receive:</strong> ${currency}${earnerAmount} (72% of offer value)</li>
                <li><strong>Vendor will receive:</strong> ${currency}${vendorAmount} (28% of offer value)</li>
              </ul>
              <p>This fair distribution ensures vendors are rewarded for creating valuable offers while you receive the majority of the value for your community support.</p>
              <h3>To Receive Your Earnings:</h3>
              <p>Please reply to this email with your preferred payment details:</p>
              ${currency === '₦' ? `
                <ul>
                  <li>Bank Name</li>
                  <li>Account Number</li>
                  <li>Account Name</li>
                </ul>
              ` : `
                <ul>
                  <li>PayPal Email or Bank Details</li>
                </ul>
              `}
              <p><em>We process payments within 24-48 hours of receiving your details.</em></p>
              <p>
                <a href="${process.env.NEXT_PUBLIC_APP_URL}/community" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                  Share Your Story
                </a>
              </p>
              <p>Please share your success story in our Community Stories section to inspire others and celebrate your win!</p>
              <p>Best regards,<br>SkwerMkt Team</p>
            </div>
          `;

          // [ADDED]: Send winner email
          try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/send-email`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                to: contributor.email,
                subject: `Congratulations! You've Won ${currency}${earnerAmount} in Community Round`,
                text: emailText,
                html: emailHtml,
              }),
            });

            if (!response.ok) {
              const errorData = await response.json();
              console.error(`Failed to send winner email to ${contributor.email}:`, errorData.error || 'Unknown error');
            }
          } catch (emailError) {
            console.error(`Error sending winner email to ${contributor.email}:`, emailError);
          }
        }

        // [ADDED]: Increment event counter
        processedEvents++;
      } catch (eventError) {
        // [ADDED]: Log per-event errors without stopping the cron job
        console.error(`Error processing event ${event.id}:`, eventError);
      }
    }

    // [REPLACED]: Original response was `{ message: \`${users.length} expiries processed\` }`
    // Replaced to include both expiries and events processed for clarity
    return NextResponse.json({ 
      message: `${processedExpiries} subscription expiries and ${processedEvents} events processed` 
    });
  } catch (error) {
    // [UNCHANGED]: Handle global errors
    console.error('Cron error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}