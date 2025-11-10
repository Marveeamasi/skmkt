'use client';

import { useState } from 'react';
import { useUser } from '@/context/UserContext';
import { logError } from '@/utils/logError';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { supabase } from '@/lib/supabase';
import { Toast } from '@/types';

type SubType = '24h' | '3d' | 'week';

interface VIPPaymentProps {
  setToast: (toast: Toast | null) => void;
}

const CURRENCY = 'NGN';
const PRICES: Record<SubType, number> = { '24h': 300, '3d': 500, 'week': 1000 };

export default function VIPPayment({ setToast }: VIPPaymentProps) {
  const { user } = useUser();
  const [selectedType, setSelectedType] = useState<SubType>('24h');
  const [loading, setLoading] = useState(false);

  const amount = PRICES[selectedType];

  const handlePayment = async () => {
    rateLimitThis( 1, 3000, 'vip-wallet-payment')
    if (!user?.id) {
      setToast({ message: 'Please log in to become a VIP.', type: 'info' });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.rpc('make_user_vip', {
        p_user_id: user.id,
        p_sub_type: selectedType,
        p_amount: amount,
        p_currency: CURRENCY,
      });

      if (error) throw error;

      setToast({
        message: `VIP activated! Enjoy ${selectedType} of premium access.`,
        type: 'success',
      });

      // Optional: refresh user context or redirect
      setTimeout(() => window.location.reload(), 1500);
    } catch (e) {
      logError(e, { context: 'VIP wallet payment' });
      const msg = 'Payment failed';
      setToast({ message: msg, type: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 bg-[var(--secondary)] rounded-xl max-w-md mx-auto">
      <h2 className="text-lg font-semibold text-[var(--primary)] mb-4">
        Become a VIP
      </h2>

      <select
        value={selectedType}
        onChange={(e) => setSelectedType(e.target.value as SubType)}
        className="w-full p-2 mb-4 rounded-lg bg-[var(--white)] text-[var(--black)]"
        disabled={loading}
      >
        <option value="24h">24 Hours – ₦{PRICES['24h']}</option>
        <option value="3d">3 Days – ₦{PRICES['3d']}</option>
        <option value="week">1 Week – ₦{PRICES['week']}</option>
      </select>

      <button
        onClick={handlePayment}
        disabled={loading || !user}
        className="w-full bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-lg hover:bg-[var(--accent)] transition-colors disabled:opacity-50"
      >
        {loading ? 'Activating VIP...' : 'Pay from Wallet'}
      </button>
    </div>
  );
} 