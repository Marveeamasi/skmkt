'use client';

import { useState } from 'react';
import OfferPremium from './OfferPremium';
import { Offer, Toast } from '@/types/index';

interface PremiumOfferBtnProps {
  offer: Partial<Offer> | null;
  brandStyles: {
    accent: string;
    button_text?: string;
    buttonStyle?: string;
  };
    setToast: (toast: Toast | null) => void;
}

const PremiumOfferBtn = ({ offer, brandStyles, setToast }: PremiumOfferBtnProps) => {
  const [showOfferPremium, setShowOfferPremium] = useState(false);

  // Don't show button if offer is already premium
  if (offer?.is_premium && offer.premium_features?.length === 1) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowOfferPremium(!showOfferPremium)}
        className="p-3 px-5 text-sm font-medium hover:opacity-80 transition cursor-pointer flex items-center gap-2"
        style={{
          background: brandStyles.accent,
          color: brandStyles.button_text || '#000000',
          borderRadius: `${brandStyles.buttonStyle || '0'}px`,
        }}
      >
        {showOfferPremium ? 'Close' : 'Add Premium Features'}
      </button>
      {showOfferPremium && (
        <div className="absolute bottom-full mb-2  w-full max-w-md">
          <OfferPremium offer={offer || {}} setToast={setToast} />
        </div>
      )}
    </div>
  );
};

export default PremiumOfferBtn;