'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/context/UserContext';
import { Offer } from '@/types';
import { logError } from '@/utils/logError';
import { rateLimitThis } from '@/utils/rateLimitThis';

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

interface PatronizeDropdownProps {
  offer: Partial<Offer>;
}

const PatronizeDropdown = ({ offer }: PatronizeDropdownProps) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [contributionPercentage, setContributionPercentage] = useState<number>(8); // Default to 8%

  const isNigeria = user?.country === 'Nigeria';
  const currency = isNigeria ? 'NGN' : 'USD';
  const offerPrice = offer.price ?? 0; // Ensure offer price is defined
  const minContribution = Math.round(offerPrice * 0.08); // 8% of offer price
  const maxContribution = Math.round(offerPrice * 0.29); // 29% of offer price
  const contributionAmount = Math.round((offerPrice * contributionPercentage) / 100); // Selected percentage
  const amountInKoboOrCents = contributionAmount * 100; // Paystack uses kobo/cents

  // Load Paystack script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => setScriptLoaded(true);
    script.onerror = () => alert('Payment system unavailable. Please try again later.');
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Async function to verify payment and store patronage
  const verifyPayment = async (
    reference: string,
    offerId: string,
    userId: string,
    userEmail: string,
    contributionAmount: number,
    contributionPercentage: number
  ) => {
    try {
      const response = await fetch('/api/verify-patronage-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ref: reference,
          offerId,
          userId,
          userEmail,
          contributionAmount,
          contributionPercentage,
        }),
      });
      const result = await response.json();
      if (result.status === 'success') {
        alert('Patronage successful! You’re now part of this Community Round.');
      } else if (result.status === 'pending') {
        alert(
          'Patronage payment initiated! For bank transfers, confirmation may take a few minutes to 24 hours. Check back soon.'
        );
      } else if (result.error) {
        alert(`Patronage payment failed: ${result.error}`);
        logError(result.error, { context: 'Patronage verification error' });
      } else {
        alert('Payment status unclear. Please check your email or contact support.');
      }
    } catch (error) {
      alert('Error verifying patronage payment. Please contact support.');
      logError(error, { context: 'Patronage verification error' });
    }
    setLoading(false);
  };

  const handlePayment = () => {
    rateLimitThis(1, 3000, `handle paystack payment for patronage`);
    if (!user) {
      alert('Please log in to patronize this offer.');
      return;
    }
    if (!scriptLoaded) {
      alert('Payment system is unavailable. Please try again later.');
      return;
    }
    if (!window.PaystackPop) {
      alert('Payment system is unavailable. Please try again later.');
      return;
    }
    if (!offer.id) {
      alert('Invalid offer ID.');
      return;
    }
    if (contributionAmount < minContribution || contributionAmount > maxContribution) {
      alert('Please select a valid contribution percentage (8%–29%).');
      return;
    }

    setLoading(true);
    const payment = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!,
      email: user.email,
      amount: amountInKoboOrCents,
      currency,
      metadata: {
        user_id: user.id,
        offer_id: offer.id,
        contribution_percentage: contributionPercentage,
        contribution_amount: contributionAmount,
      },
      channels: isNigeria ? ['card', 'bank', 'bank_transfer'] : ['card'],
      callback: (response: { reference: string; status: string }) => {
        verifyPayment(response.reference, offer.id ?? '', user.id, user.email, contributionAmount, contributionPercentage);
      },
      onClose: () => {
        alert('Patronage payment cancelled.');
        setLoading(false);
      },
    });
    try {
      payment.openIframe();
    } catch (error) {
      logError(error, { context: 'Error opening Paystack iframe' });
      alert('Failed to initiate patronage payment. Please try again.');
      setLoading(false);
    }
  };

  // Generate percentage options (8% to 29% in steps of 1%)
  const percentageOptions = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];

  return (
    <div className="p-4 bg-[var(--secondary)] rounded-xl max-w-md mx-auto">
      <h2 className="text-lg font-semibold text-[var(--primary)] mb-2">Patronize Offer</h2>
      <div className="mb-4">
        <label htmlFor="contribution" className="block text-sm text-[var(--dark)] mb-2">
          Select Contribution Percentage (8%–29%)
        </label>
        <select
          id="contribution"
          value={contributionPercentage}
          onChange={(e) => setContributionPercentage(Number(e.target.value))}
          className="w-full p-2 rounded-lg bg-[var(--white)] text-[var(--black)]"
        >
          {percentageOptions.map((percent) => (
            <option key={percent} value={percent}>
              {percent}% ({isNigeria ? `₦${Math.round((offerPrice * percent) / 100)}` : `$${((offerPrice * percent) / 100 / 1600).toFixed(2)}`})
            </option>
          ))}
        </select>
      </div>
      <button
        onClick={handlePayment}
        disabled={loading || !user || !scriptLoaded || !offer.id}
        className="w-full bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-lg hover:bg-[var(--accent)] transition-colors"
      >
        {loading ? 'Processing...' : 'Patronize Now'}
      </button>
      {isNigeria && (
        <p className="text-xs text-[var(--dark)] mt-2">
          Pay via card, bank, or bank transfer to a virtual account (details shown in popup).
        </p>
      )}
    </div>
  );
};

export default PatronizeDropdown;