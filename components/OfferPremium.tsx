'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext';
import { supabase } from '@/lib/supabase';

// Define PaystackPop type
interface PaystackPop {
  setup: (config: {
    key: string;
    email: string;
    amount: number;
    currency: string;
    metadata?: Record<string, any>;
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
  offerId: string;
}

const OfferPremium = ({ offerId }: OfferPremiumProps) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [premiumFeature, setPremiumFeature] = useState<string>('highlight');

  const pricesNGN: Record<string, number> = {
    highlight: 1000,
    top: 2000,
    urgent: 1500,
  }; // In Naira
  const pricesUSD: Record<string, number> = {
    highlight: 1,
    top: 2,
    urgent: 1.5,
  }; // Approx USD
  const isNigeria = user?.country === 'Nigeria';
  const currency = isNigeria ? 'NGN' : 'USD';
  const amount = isNigeria
    ? pricesNGN[premiumFeature] * 100
    : pricesUSD[premiumFeature] * 100; // Paystack uses kobo/cents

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
  const verifyPayment = async (reference: string, offerId: string, feature: string, userId: string) => {
    try {
      const response = await fetch('/api/verify-offer-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: reference, offerId, feature, userId }),
      });
      const result = await response.json();
      console.log('Verify offer payment result:', result);
      if (result.error) {
        alert('Payment verification failed. Try again.');
        console.error(result.error);
      } else {
        alert('Premium feature activated for your offer!');
        await supabase
          .from('offers')
          .update({
            is_premium: true,
            premium_features: { [feature]: true },
            premium_payment_ref: reference,
          })
          .eq('id', offerId);
      }
    } catch (error) {
      alert('Error verifying payment.');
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
    if (!offerId) {
      alert('Invalid offer ID.');
      return;
    }

    setLoading(true);
    const payment = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!, // Test Public Key
      email: user.email,
      amount,
      currency,
      metadata: { user_id: user.id, offer_id: offerId, premium_feature: premiumFeature },
      channels: isNigeria ? ['card', 'bank_transfer'] : ['card'],
      callback: (response: { reference: string; status: string }) => {
        console.log('Paystack callback response:', response);
        if (response.status !== 'success') {
          alert('Payment failed or was cancelled.');
          setLoading(false);
          return;
        }
        verifyPayment(response.reference, offerId, premiumFeature, user.id);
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
        <option value="highlight">
          Highlight ({isNigeria ? `₦${pricesNGN.highlight}` : `$${pricesUSD.highlight}`})
        </option>
        <option value="top">
          Top Listing ({isNigeria ? `₦${pricesNGN.top}` : `$${pricesUSD.top}`})
        </option>
        <option value="urgent">
          Urgent ({isNigeria ? `₦${pricesNGN.urgent}` : `$${pricesUSD.urgent}`})
        </option>
      </select>
      <button
        onClick={handlePayment}
        disabled={loading || !user || !scriptLoaded || !offerId}
        className="w-full bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-lg hover:bg-[var(--accent)] transition-colors"
      >
        {loading ? 'Processing...' : 'Pay Now'}
      </button>
      {isNigeria && (
        <p className="text-xs text-[var(--dark)] mt-2">
          Pay via card or bank transfer to a virtual account (details shown in popup).
        </p>
      )}
    </div>
  );
};

export default OfferPremium;