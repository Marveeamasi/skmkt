// app/api/verify-offer-payment/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import axios from 'axios';

export async function POST(req: Request) {
  try {
    const { ref, offerId, features } = await req.json();

    // Validate input
    if (!ref || !offerId || !features) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify transaction with Paystack
    const response = await axios.get(`https://api.paystack.co/transaction/verify/${ref}`, {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    });

    if (response.data.status && response.data.data.status === 'success') {
      // Construct premium features
      const premiumFeatures: Record<string, any> = {};
      if (features.video2min) premiumFeatures.video_duration = 120;
      if (features.media10) premiumFeatures.media_limit = 10;
      if (features.premiumTheme) premiumFeatures.theme = 'premium1';

      // Update offer in Supabase
      const { error } = await supabase
        .from('offers')
        .update({
          is_premium: true,
          premium_features: premiumFeatures,
          premium_payment_ref: ref,
        })
        .eq('id', offerId);

      if (error) {
        console.error('Supabase update error:', error);
        return NextResponse.json({ error: 'Failed to update offer' }, { status: 500 });
      }

      return NextResponse.json({ status: 'success' });
    }

    return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}