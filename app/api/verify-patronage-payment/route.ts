import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import axios from 'axios';

export async function POST(request: NextRequest) {
  try {
    const { ref, offerId, userId, contributionAmount, contributionPercentage, userEmail } = await request.json();

    // Validate input
    if (!ref || !offerId || !userId || !contributionAmount || !contributionPercentage || !userEmail) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Idempotency check
    const { data: existingContributor } = await supabase
      .from('contributors')
      .select('payment_reference')
      .eq('payment_reference', ref)
      .single();
    if (existingContributor) {
      console.log('API: Patronization transaction already processed');
      return NextResponse.json({ status: 'already_processed', message: 'Patronage already recorded' }, { status: 200 });
    }

    // Verify payment with Paystack
    const paystackResponse = await axios.get(`https://api.paystack.co/transaction/verify/${ref}`, {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    });

    const paymentData = paystackResponse.data.data;
    if (paymentData.status !== 'success') {
      return NextResponse.json({ status: 'pending', message: 'Payment not yet confirmed' }, { status: 200 });
    }

    // Ensure payment amount matches
    const expectedAmount = contributionAmount * 100; // Convert to kobo/cents
    if (paymentData.amount !== expectedAmount) {
      console.error('Payment amount mismatch', { expectedAmount, actualAmount: paymentData.amount });
      return NextResponse.json({ error: 'Payment amount mismatch' }, { status: 400 });
    }

    // Fetch offer details to get item name and price
    const { data: offer, error: offerError } = await supabase
      .from('offers')
      .select('title, price')
      .eq('id', offerId)
      .single();

    if (offerError || !offer) {
      console.error('Offer not found', { offerId, error: offerError });
      return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
    }

    // Find an open event
    const { data: eventData, error: eventError } = await supabase
      .from('events')
      .select('id')
      .eq('status', 'open')
      .single();

    let event = eventData;

    // If no open event exists, create a new one with 2-day duration
    if (eventError || !event) {
      const openDate = new Date();
      const closeDate = new Date(openDate.getTime() + 2 * 24 * 60 * 60 * 1000); // 2 days later
      const { data: newEvent, error: newEventError } = await supabase
        .from('events')
        .insert([{ open_date: openDate.toISOString(), close_date: closeDate.toISOString(), status: 'open' }])
        .select('id')
        .single();

      if (newEventError || !newEvent) {
        console.error('Failed to create event', { error: newEventError });
        return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
      }
      event = newEvent;
    }

    // Add user as a contributor
    const { error: contributorError } = await supabase.from('contributors').insert([
      {
        event_id: event.id,
        offer_id: offerId,
        user_id: userId,
        item_name: offer.title,
        offer_price: offer.price,
        contribution_amount: contributionAmount,
        contribution_percentage: contributionPercentage,
        email: userEmail,
        payment_reference: ref,
      },
    ]);

    if (contributorError) {
      console.error('Failed to add contributor', { error: contributorError });
      return NextResponse.json({ error: 'Failed to record patronage' }, { status: 500 });
    }

    return NextResponse.json({ status: 'success', message: 'Patronage recorded successfully' }, { status: 200 });
  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}