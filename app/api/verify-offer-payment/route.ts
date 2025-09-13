import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import axios from 'axios';

// Define premium features type
interface PremiumFeatures {
  video_duration?: number;
  media_limit?: number;
  theme?: string;
}

export async function POST(req: Request) {
  try {
    const { ref, offerId, feature, userId } = await req.json();

    // Validate input
    if (!ref || !offerId || !feature || !userId) {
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
      const premiumFeatures: Record<string, string | number | boolean> = {};
      if (feature === 'video') premiumFeatures.video_duration = 120;
      if (feature === 'images') premiumFeatures.media_limit = 10;
      if (feature === 'alert') premiumFeatures.theme = 'premium1';

      // Update offer in Supabase
      const { error } = await supabase
        .from('offers')
        .update({
          is_premium: true,
          premium_features: premiumFeatures,
          premium_payment_ref: ref,
        })
        .eq('id', offerId)
        .eq('user_id', userId); // Add userId check for security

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