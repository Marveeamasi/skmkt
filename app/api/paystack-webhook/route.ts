import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { createHmac } from 'crypto';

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
      const userId = metadata.user_id;
      const type = metadata.sub_type;

      let expiry;
      if (type === '24h') expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      else if (type === '3d') expiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
      else if (type === 'week') expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      else {
        return NextResponse.json({ error: 'Invalid subscription type' }, { status: 400 });
      }

      const { error } = await supabase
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

      if (error) {
        console.error('Supabase update error:', error);
        return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
      }

      return NextResponse.json({ status: 'success' });
    }

    return NextResponse.json({ status: 'ignored' });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}