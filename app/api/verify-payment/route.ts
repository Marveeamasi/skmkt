// app/api/verify-payment/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import axios from 'axios';

export async function POST(req: Request) {
  try {
    const { ref, type, userId } = await req.json();

    // Validate input
    if (!ref || !type || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Verify transaction with Paystack
    const response = await axios.get(`https://api.paystack.co/transaction/verify/${ref}`, {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    });

    if (response.data.status && response.data.data.status === 'success') {
      // Calculate expiry based on subscription type
      let expiry;
      if (type === '24h') expiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      else if (type === '3d') expiry = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
      else if (type === 'week') expiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      else {
        return NextResponse.json({ error: 'Invalid subscription type' }, { status: 400 });
      }

      // Update user in Supabase
      const { error } = await supabase
        .from('users')
        .update({
          ispremium: true,
          subbed: true,
          sub_type: type,
          sub_expiry: expiry,
          payment_status: 'paid',
          payment_ref: ref,
        })
        .eq('id', userId);

      if (error) {
        console.error('Supabase update error:', error);
        return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
      }

      return NextResponse.json({ status: 'success' });
    }

    return NextResponse.json({ error: 'Payment verification failed' }, { status: 400 });
  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}