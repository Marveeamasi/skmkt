'use client';

import { useState } from 'react';
import VIPPayment from './VIPPayment';
import { User } from '@/types/index';
import { IoIosPricetag, IoIosRemoveCircleOutline } from 'react-icons/io';

interface PremiumUserBtnProps {
  user: User | null;
  brandStyles: {
    accent: string;
    button_text?: string;
    action: string;
    buttonStyle?: string;
  };
}

const PremiumUserBtn = ({ user, brandStyles }: PremiumUserBtnProps) => {
  const [showVIPPayment, setShowVIPPayment] = useState(false);

  // Don't show button if user is already premium
  if (user?.ispremium) {
    return null;
  }

  return (
    <div className="relative">
      {showVIPPayment ? <IoIosRemoveCircleOutline className='absolute' style={{color: brandStyles.button_text}}/> : <IoIosPricetag className='absolute' style={{color: brandStyles.button_text}}/>}
      <button
        onClick={() => setShowVIPPayment(!showVIPPayment)}
        className="p-2 px-4 text-sm font-medium hover:opacity-80 transition cursor-pointer flex items-center justify-center gap-2"
        style={{
          background: brandStyles.accent,
          color: brandStyles.button_text || '#ffffff',
          fontFamily: brandStyles.action,
          borderRadius: `${brandStyles.buttonStyle || '0'}px`,
        }}
      >
        {showVIPPayment ? 'Close' : 'Enjoy VIP Previleges'}
      </button>
      {showVIPPayment && (
        <div className="absolute bottom-full mb-2 w-full max-w-md z-10">
          <VIPPayment />
        </div>
      )}
    </div>
  );
};

export default PremiumUserBtn;