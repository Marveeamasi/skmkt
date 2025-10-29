import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import axios from 'axios';

export async function POST(req: Request) {
  try {
    const { reference, userId } = await req.json();

    // Validate input
    if (!reference || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Check if already processed
    const { data: existingTransaction } = await supabase
      .from('wallet_transactions')
      .select('status')
      .eq('payment_reference', reference)
      .eq('user_id', userId)
      .single();

    if (existingTransaction && existingTransaction.status === 'completed') {
      return NextResponse.json({ status: 'already_processed' });
    }

    // Verify transaction with Paystack
    const response = await axios.get(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    });

    const paystackStatus = response.data.data.status;

    if (paystackStatus === 'success') {
      // Get wallet
      const { data: wallet, error: walletError } = await supabase
        .from('wallets')
        .select('id, balance, currency')
        .eq('user_id', userId)
        .single();

      if (walletError || !wallet) {
        console.error('Wallet not found:', walletError);
        return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
      }

      // Get transaction amount
      const { data: transaction, error: transactionError } = await supabase
        .from('wallet_transactions')
        .select('amount')
        .eq('payment_reference', reference)
        .eq('user_id', userId)
        .single();

      if (transactionError || !transaction) {
        console.error('Transaction not found:', transactionError);
        return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
      }

      const topUpAmount = parseFloat(transaction.amount.toString());

      // Update transaction to completed
      const { error: updateTransactionError } = await supabase
        .from('wallet_transactions')
        .update({
          status: 'completed',
          description: `Wallet top-up completed via Paystack`,
        })
        .eq('payment_reference', reference)
        .eq('user_id', userId);

      if (updateTransactionError) {
        console.error('Transaction update error:', updateTransactionError);
        return NextResponse.json({ error: 'Failed to update transaction' }, { status: 500 });
      }

      // Update wallet balance
      const { error: updateWalletError } = await supabase
        .from('wallets')
        .update({
          balance: wallet.balance + topUpAmount,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);

      if (updateWalletError) {
        console.error('Wallet update error:', updateWalletError);
        return NextResponse.json({ error: 'Failed to update wallet' }, { status: 500 });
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