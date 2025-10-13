'use client';

import { useState } from 'react';
import { Offer } from '@/types/index';
import PatronizeDropdown from './PatronizeDropdown';
import { LiaHandshakeSolid } from 'react-icons/lia';

interface PatronizeBtnProps {
  offer: Partial<Offer> | null;
  marginLeft?: boolean;
}

const PatronizeBtn = ({ offer, marginLeft = true }: PatronizeBtnProps) => {
  const [showPatronizeDropdown, setShowPatronizeDropdown] = useState(false);

  // Don't show button if offer is already premium
  if (offer?.is_premium && offer.premium_features?.length === 1) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowPatronizeDropdown(!showPatronizeDropdown)}
        style={{background: showPatronizeDropdown? 'var(--danger)' : 'var(--primary)'}}
        className={`p-1 px-2 text-[10px] font-medium hover:opacity-80 text-[var(--white)] rounded-sm ${marginLeft && 'ml-3'} mb-2 transition cursor-pointer flex items-center gap-1`}
      >
       <LiaHandshakeSolid className='text-xs' /> {showPatronizeDropdown ? 'Cancel' : 'Patronize and Earn'}
      </button>
      {showPatronizeDropdown && (
        <div className="absolute bottom-full mb-2  w-full max-w-md">
          <PatronizeDropdown offer={offer || {}} />
        </div>
      )}
    </div>
  );
};

export default PatronizeBtn;