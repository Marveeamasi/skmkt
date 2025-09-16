'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext';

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

// Define allowed subscription types
type SubType = '24h' | '3d' | 'week';

const VIPPayment = () => {
  const { user } = useUser();
  const [selectedType, setSelectedType] = useState<SubType>('24h');
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  const pricesNGN: Record<SubType, number> = { '24h': 300, '3d': 500, 'week': 1000 }; // In Naira
  const pricesUSD: Record<SubType, number> = { '24h': 0.3, '3d': 0.5, 'week': 1 }; // In USD
  const isNigeria = user?.country === 'Nigeria';
  const currency = isNigeria ? 'NGN' : 'USD';
  const amount = Math.round((isNigeria ? pricesNGN[selectedType] : pricesUSD[selectedType]) * 100); // Paystack uses kobo/cents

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
  const verifyPayment = async (reference: string, type: SubType, userId: string) => {
  try {
    const response = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref: reference, type, userId }),
    });
    const result = await response.json();
    console.log('Verify payment result:', result);
    if (result.status === 'success') {
      alert('VIP activated! You’ll be featured at the top.');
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
      alert('Please log in to become a VIP.');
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

    setLoading(true);
    const payment = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!,
      email: user.email,
      amount,
      currency,
      metadata: { user_id: user.id, sub_type: selectedType },
      channels: isNigeria ? ['card', 'bank', 'bank_transfer'] : ['card'],
      callback: (response: { reference: string; status: string }) => {
  console.log('Paystack callback response:', response);
  // Always verify, regardless of callback status
  verifyPayment(response.reference, selectedType, user.id);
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
      <h2 className="text-lg font-semibold text-[var(--primary)] mb-4">Become a VIP</h2>
      <select
        value={selectedType}
        onChange={(e) => setSelectedType(e.target.value as SubType)}
        className="w-full p-2 mb-4 rounded-lg bg-[var(--white)] text-[var(--black)]"
      >
        <option value="24h">24 Hours ({isNigeria ? `₦${pricesNGN['24h']}` : `$${pricesUSD['24h']}`})</option>
        <option value="3d">3 Days ({isNigeria ? `₦${pricesNGN['3d']}` : `$${pricesUSD['3d']}`})</option>
        <option value="week">1 Week ({isNigeria ? `₦${pricesNGN['week']}` : `$${pricesUSD['week']}`})</option>
      </select>
      <button
        onClick={handlePayment}
        disabled={loading || !user || !scriptLoaded}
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

export default VIPPayment;