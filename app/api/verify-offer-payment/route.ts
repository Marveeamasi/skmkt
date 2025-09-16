import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import axios from 'axios';
import { PremiumFeatureType } from '@/types';

export async function POST(req: Request) {
  try {
    const { ref, offerId, feature, userId, premiumFeatures = [] } = await req.json(); // Default to empty array

    // Validate input
    if (!ref || !offerId || !feature || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if already processed
    const { data: existingOffer } = await supabase
      .from('offers')
      .select('premium_payment_ref')
      .eq('id', offerId)
      .eq('vendorid', userId)
      .single();
    if (existingOffer && existingOffer.premium_payment_ref === ref) {
      return NextResponse.json({ status: 'already_processed' });
    }

    // Verify transaction with Paystack
    const response = await axios.get(`https://api.paystack.co/transaction/verify/${ref}`, {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    });

    const paystackStatus = response.data.data.status;

    if (paystackStatus === 'success') {
      // Construct premium features (ensure array)
      const premiumFeaturesArray: PremiumFeatureType = Array.isArray(premiumFeatures) ? [...premiumFeatures] : [];
      if (feature === 'more media' && !premiumFeaturesArray.includes(feature)) {
        premiumFeaturesArray.push(feature);
      }
      if (feature === 'alert on relevant needs' && !premiumFeaturesArray.includes(feature)) {
        premiumFeaturesArray.push(feature);
      }

      // Update offer in Supabase
      const { error } = await supabase
        .from('offers')
        .update({
          is_premium: true,
          premium_features: premiumFeaturesArray,
          premium_payment_ref: ref,
        })
        .eq('id', offerId)
        .eq('vendorid', userId);

      if (error) {
        console.error('Supabase update error:', error);
        return NextResponse.json({ error: 'Failed to update offer' }, { status: 500 });
      }

      return NextResponse.json({ status: 'success' });
    } else if (paystackStatus === 'pending') {
      return NextResponse.json({ status: 'pending', message: 'Awaiting confirmation' });
    }

    return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}