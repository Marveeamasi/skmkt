'use client';

import { useState } from 'react';
import { useUser } from '@/context/UserContext';
import { Offer, Toast } from '@/types';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { supabase } from '@/lib/supabase';
import { logError } from '@/utils/logError';


interface OfferPremiumProps {
  offer: Partial<Offer>;
  setToast: (toast: Toast | null) => void;
}

const PREMIUM_COST = 1500;          // ₦
const CURRENCY = 'NGN';
const FEATURE_LABEL = 'alert on relevant needs';

export default function OfferPremium({ offer,  setToast }: OfferPremiumProps) {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    rateLimitThis(1, 3000, 'premium offer handle payment');
    if (!user?.id || !offer.id) return;
    if (offer.premium_features?.includes(FEATURE_LABEL)) {
      setToast({message:'Already premium', type: 'info'});
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .rpc('make_offer_premium', {
          p_offer_id: offer.id,
          p_user_id: user.id,
          p_feature: FEATURE_LABEL,
          p_amount: PREMIUM_COST,
          p_currency: CURRENCY,
        });

      if (error) throw error;

      setToast({message:'Premium activated!', type: 'success'});
      // optional: refresh offer data
      window.location.reload();
    } catch (e) {
      logError(e, {context: `from handle payment from offer premium`})
      setToast({message: 'Something went wrong', type: 'error'});
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4 bg-[var(--secondary)] rounded-xl max-w-md mx-auto">
      <h2 className="text-lg font-semibold text-[var(--primary)] mb-4">
        Add Premium Features
      </h2>

      <select
        disabled
        className="w-full p-2 mb-4 rounded-lg bg-[var(--white)] text-[var(--black)] opacity-60"
      >
        <option>{FEATURE_LABEL} ₦{PREMIUM_COST}</option>
      </select>

      <button
        onClick={handlePayment}
        disabled={loading || !user || !offer.id}
        className="w-full bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-lg hover:bg-[var(--accent)] transition-colors disabled:opacity-50"
      >
        {loading ? 'Processing...' : 'Pay from Wallet'}
      </button>
    </div>
  );
}