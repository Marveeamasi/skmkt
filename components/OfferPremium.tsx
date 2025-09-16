'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext';
import { supabase } from '@/lib/supabase';
import { Offer, PremiumFeatureType } from '@/types';

// Define PaystackPop type
interface PaystackPop {
  setup: (config: {
    key: string;
    email: string;
    amount: number;
    currency: string;
    metadata?: Record<string, string | number | boolean>;
    channels?: string[];
    onClose: () => void;
    callback: (response: { reference: string; status: string }) => void;
  }) => { openIframe: () => void };
}

declare global {
  interface Window {
    PaystackPop: PaystackPop;
  }
}

interface OfferPremiumProps {
  offer: Partial<Offer>;
}

const OfferPremium = ({ offer }: OfferPremiumProps) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [premiumFeature, setPremiumFeature] = useState<string>('');

  const pricesNGN: Record<string, number> = {
    media: 500,
    alert: 1500,
  }; // In Naira
  const pricesUSD: Record<string, number> = {
    media: 0.5,
    alert: 1.5,
  }; // In USD
  const isNigeria = user?.country === 'Nigeria';
  const currency = isNigeria ? 'NGN' : 'USD';
  const amount = Math.round((isNigeria ? pricesNGN[premiumFeature] : pricesUSD[premiumFeature]) * 100); // Paystack uses kobo/cents

  // Load Paystack script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => {
      console.log('Paystack script loaded, PaystackPop:', window.PaystackPop);
      setScriptLoaded(true);
    };
    script.onerror = () => {
      console.error('Failed to load Paystack script');
      alert('Failed to load payment script. Please try again later.');
    };
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Async function to verify payment
const verifyPayment = async (reference: string, offerId: string, feature: string, userId: string, premiumFeatures: PremiumFeatureType) => {
  try {
    const response = await fetch('/api/verify-offer-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: reference, offerId, feature, userId, premiumFeatures }),
    });
    const result = await response.json();
    console.log('Verify offer payment result:', result);
    if (result.status === 'success') {
      alert('Premium feature activated for your offer! Refresh to see changes.');
      // Optional: window.location.reload(); or re-fetch offer via context
    } else if (result.status === 'pending') {
      alert('Payment initiated successfully! For bank transfers, confirmation may take a few minutes to 24 hours. Check back soon or contact support if delayed.');
    } else if (result.error) {
      alert(`Payment verification failed: ${result.error}`);
      console.error('Verification error:', result.error);
    } else {
      alert('Payment status unclear. Please check your email or contact support.');
    }
  } catch (error) {
    alert('Error verifying payment. Please contact support.');
    console.error('Verification error:', error);
  }
  setLoading(false);
};

  const handlePayment = () => {
    if (!user) {
      alert('Please log in to add premium features.');
      return;
    }
    if (!scriptLoaded) {
      alert('Payment script not loaded yet. Please try again.');
      return;
    }
    if (!window.PaystackPop) {
      console.error('PaystackPop is undefined');
      alert('Paystack payment system is unavailable. Please try again later.');
      return;
    }
    if (!offer.id) {
      alert('Invalid offer ID.');
      return;
    }

    setLoading(true);
    const payment = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!,
      email: user.email,
      amount,
      currency,
      metadata: { user_id: user.id, offer_id: offer.id, premium_feature: premiumFeature },
      channels: isNigeria ? ['card', 'bank', 'bank_transfer'] : ['card'],
      callback: (response: { reference: string; status: string }) => {
  console.log('Paystack callback response:', response);
  // Always verify, regardless of callback status
  verifyPayment(response.reference, offer.id ?? '', premiumFeature, user.id, offer.premium_features ?? []);
},
      onClose: () => {
        console.log('Paystack payment closed');
        alert('Payment cancelled.');
        setLoading(false);
      },
    });
    try {
      payment.openIframe();
    } catch (error) {
      console.error('Error opening Paystack iframe:', error);
      alert('Failed to initiate payment. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="p-4 bg-[var(--secondary)] rounded-xl max-w-md mx-auto">
      <h2 className="text-lg font-semibold text-[var(--primary)] mb-4">Add Premium Features</h2>
      <select
        value={premiumFeature}
        onChange={(e) => setPremiumFeature(e.target.value)}
        className="w-full p-2 mb-4 rounded-lg bg-[var(--white)] text-[var(--black)]"
      >
        {!offer.premium_features?.includes('more media') && <option value="more media">
         5+ images and Up to 2mins video ({isNigeria ? `₦${pricesNGN.video}` : `$${pricesUSD.video}`})
        </option>}
       {!offer.premium_features?.includes('alert on relevant needs') && <option value="alert on relevant needs">
          Place needs alert ({isNigeria ? `₦${pricesNGN.alert}` : `$${pricesUSD.alert}`})
        </option>}
      </select>
      <button
        onClick={handlePayment}
        disabled={loading || !user || !scriptLoaded || !offer.id}
        className="w-full bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-lg hover:bg-[var(--accent)] transition-colors"
      >
        {loading ? 'Processing...' : 'Pay Now'}
      </button>
      {isNigeria && (
        <p className="text-xs text-[var(--dark)] mt-2">
          Pay via card, bank, or bank transfer to a virtual account (details shown in popup).
        </p>
      )}
    </div>
  );
};

export default OfferPremium;