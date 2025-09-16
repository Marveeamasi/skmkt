import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { createHmac } from 'crypto';
import { PremiumFeatureType } from '@/types';

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const signature = req.headers.get('x-paystack-signature');
    const secret = process.env.PAYSTACK_SECRET_KEY;

    // Verify signature
    if (!secret) {
      console.error('PAYSTACK_SECRET_KEY is not set');
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }
    const hash = createHmac('sha512', secret).update(body).digest('hex');
    if (hash !== signature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);
    if (event.event === 'charge.success') {
   const { reference, metadata } = event.data;
const hasUserId = metadata.user_id;
const hasOfferId = metadata.offer_id;

if (hasUserId && metadata.sub_type) {
  // Existing VIP logic (with idempotency from previous fix)
  const userId = metadata.user_id as string;
  const type = metadata.sub_type as string;

  // Idempotency check (as before)
  const { data: existingUser } = await supabase
    .from('users')
    .select('payment_ref')
    .eq('id', userId)
    .single();
  if (existingUser && existingUser.payment_ref === reference) {
    console.log('Webhook: VIP transaction already processed');
    return NextResponse.json({ status: 'already_processed' });
  }

  // Expiry calc and user update (as before)
  let expiry;
  if (type === '24h') expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  else if (type === '3d') expiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
  else if (type === 'week') expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  else {
    return NextResponse.json({ error: 'Invalid subscription type' }, { status: 400 });
  }

  const { error: userError } = await supabase
    .from('users')
    .update({
      ispremium: true,
      subbed: true,
      sub_type: type,
      sub_expiry: expiry,
      payment_status: 'paid',
      payment_ref: reference,
    })
    .eq('id', userId);

  if (userError) {
    console.error('Supabase user update error:', userError);
    return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
  }

  return NextResponse.json({ status: 'success' });
} else if (hasOfferId && metadata.premium_feature) {
  // New: Offer logic
  const offerId = metadata.offer_id as string;
  const feature = metadata.premium_feature as string;
  const userId = metadata.user_id as string;  // Assume always present for security

  // Idempotency check
  const { data: existingOffer } = await supabase
    .from('offers')
    .select('premium_payment_ref')
    .eq('id', offerId)
    .eq('vendorid', userId)
    .single();
  if (existingOffer && existingOffer.premium_payment_ref === reference) {
    console.log('Webhook: Offer transaction already processed');
    return NextResponse.json({ status: 'already_processed' });
  }

  // Fetch current offer to get existing premium_features
  const { data: currentOffer, error: fetchError } = await supabase
    .from('offers')
    .select('premium_features')
    .eq('id', offerId)
    .eq('vendorid', userId)
    .single();
  if (fetchError || !currentOffer) {
    console.error('Failed to fetch offer:', fetchError);
    return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
  }

  // Construct new features (mirror verify logic)
  const premiumFeaturesArray: PremiumFeatureType = Array.isArray(currentOffer.premium_features) ? [...currentOffer.premium_features] : [];
  if (feature === 'more media' && !premiumFeaturesArray.includes(feature)) {
    premiumFeaturesArray.push(feature);
  }
  if (feature === 'alert on relevant needs' && !premiumFeaturesArray.includes(feature)) {
    premiumFeaturesArray.push(feature);
  }

  // Update offer
  const { error: offerError } = await supabase
    .from('offers')
    .update({
      is_premium: true,
      premium_features: premiumFeaturesArray,
      premium_payment_ref: reference,
    })
    .eq('id', offerId)
    .eq('vendorid', userId);

  if (offerError) {
    console.error('Supabase offer update error:', offerError);
    return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
  }

  return NextResponse.json({ status: 'success' });
} else {
  // Unknown metadata
  console.log('Webhook: Unknown event metadata', metadata);
  return NextResponse.json({ status: 'ignored' });
}
    }

    return NextResponse.json({ status: 'ignored' });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}