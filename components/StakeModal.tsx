'use client';

import { useState } from 'react';
import { getCurrencySymbol, Offer, Toast } from '@/types';
import { handleStakeItem } from '@/utils/handleStakeItem';

interface StakeModalProps {
  offer: Offer;
  userId: string;
  onClose: () => void;
  setToast: (toast: Toast | null) => void;
}

export default function StakeModal({ offer, userId, onClose, setToast }: StakeModalProps) {
  const itemPrice = offer.price ?? 0;

  const [stakePercent, setStakePercent] = useState<string>('26');
  const [stakeAmount, setStakeAmount] = useState<number>(
    Math.round((itemPrice * 26) / 100)
  );
  const [isLoading, setIsLoading] = useState(false);

  const handleStake = async () => {
    let effectivePercent = parseInt(stakePercent, 10) || 0;
    let needUpdate = false;

    if (effectivePercent < 6) {
      effectivePercent = 6;
      needUpdate = true;
    }
    if (effectivePercent > 44) {
      effectivePercent = 44;
      needUpdate = true;
    }

    const effectiveAmount = Math.round((itemPrice * effectivePercent) / 100);

    if (effectiveAmount <= 0) {
      setToast({ message: 'Please enter a valid stake percentage (6-44).', type: 'error' });
      return;
    }

    if (needUpdate) {
      setStakePercent(effectivePercent.toString());
      setStakeAmount(effectiveAmount);
      setToast({ message: 'Please enter a valid stake percentage (6-44).', type: 'info' });
      return;
    }

    setIsLoading(true);
    try {
      await handleStakeItem({
        userid: userId,
        stake: effectiveAmount,
        itemprice: itemPrice,
        itemid: offer.id,
        vendorid: offer.vendorid,
      });
      setToast({ message: 'Stake submitted successfully!', type: 'success' });
      onClose();
    } catch {
      setToast({ message: 'Failed to submit stake. Please try again.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePercentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/^0+/, '');
    if (value === '') {
      setStakePercent('');
      setStakeAmount(0);
      return;
    }

    const num = parseInt(value, 10);
    if (!isNaN(num)) {
      setStakePercent(value);
      setStakeAmount(Math.round((itemPrice * num) / 100));
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-[var(--light)] backdrop-blur-[2px] z-50"
      onClick={onClose}
    >
      <div
        className="bg-[var(--white)] p-6 rounded-lg shadow-lg max-w-[400px] w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold mb-4 text-[var(--black)]">
          Commit on {offer.title}:{' '}
          <span className="text-[var(--primary)]">
            {getCurrencySymbol(offer.currency ?? 'NGN')}
            {offer.price}
          </span>
        </h2>

        {/* Percent Input */}
        <div className="mb-4">
          <label className="block text-sm mb-1 text-[var(--dark)]">
            Commit Percent (6-44%)
          </label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            value={stakePercent}
            onChange={handlePercentChange}
            className="w-full px-3 py-2 border border-[var(--light)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
        </div>

        {/* Amount Display */}
        <div className="mb-4">
          <label className="block text-sm mb-1 text-[var(--dark)]">
            Commit Amount (Read-only)
          </label>
          <input
            type="text"
            value={`${getCurrencySymbol(offer.currency ?? 'NGN')} ${stakeAmount.toFixed(2)}`}
            readOnly
            className="w-full px-3 py-2 border border-[var(--light)] rounded-md bg-[var(--light)] cursor-not-allowed"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[var(--secondary)] text-[var(--black)] rounded-md hover:bg-[var(--light)] transition-colors"
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            onClick={handleStake}
            className="px-4 py-2 bg-[var(--primary)] text-[var(--white)] rounded-md hover:bg-[var(--accent)] transition-colors"
            disabled={isLoading}
          >
            {isLoading ? 'Commiting...' : 'Commit'}
          </button>
        </div>
      </div>
    </div>
  );
}
