// app/api/schedule/route.ts
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  try {
    const { data: users, error } = await supabase
      .from('users')
      .select('id, sub_expiry, sub_type')
      .eq('ispremium', true)
      .not('sub_type', 'eq', 'gifted')
      .lt('sub_expiry', new Date().toISOString());

    if (error) {
      console.error('Supabase query error:', error);
      return NextResponse.json({ error: 'Database query failed' }, { status: 500 });
    }

    for (const user of users) {
  await supabase
    .from('users')
    .update({
      ispremium: false,
      subbed: false,
      payment_status: 'expired',
      sub_type: null,  // Optional: Clear sub_type
      sub_expiry: null,  // Optional: Clear expiry
    })
    .eq('id', user.id)
    .eq('ispremium', true);  // Ensure only if still marked premium
}
    return NextResponse.json({ message: `${users.length} expiries processed` });
  } catch (error) {
    console.error('Cron error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}