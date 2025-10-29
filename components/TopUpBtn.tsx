'use client';

import { useState } from 'react';
import TopUpPayment from './TopUpPayment';

const TopUpBtn = () => {
  const [showTopUpPayment, setShowTopUpPayment] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setShowTopUpPayment(!showTopUpPayment)}
        className={`p-2 text-xs font-medium hover:opacity-80 transition text-[var(--black)] border ${!showTopUpPayment? 'border-[var(--light)]' : 'border-[var(--accent)]'} rounded-[30px] cursor-pointer flex items-center justify-center gap-2`}
      >
        {showTopUpPayment ? 'Close' : 'Top Up Balance'}
      </button>
      {showTopUpPayment && (
        <div className="absolute top-full mt-2 w-full max-sm:left-[-300%] min-w-[300px] z-[1111]">
          <TopUpPayment/>
        </div>
      )}
    </div>
  );
};

export default TopUpBtn;