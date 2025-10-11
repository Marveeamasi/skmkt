'use client';

import { logError } from '@/utils/logError';
import { useCallback } from 'react';
import { TbWorldShare } from 'react-icons/tb';

interface Toast {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ShareComponentProps {
  setToast: (toast: Toast | null) => void;
  share: string;
}

export const ShareComponent = ({ share, setToast }: ShareComponentProps) => {
  const handleShare = useCallback(async () => {
    const textToShare = share.trim() || 'Default share text'; // Fallback if share is empty

    // Ensure textToShare is not empty
    if (!textToShare) {
      return;
    }

    // Always copy to clipboard
    try {
      await navigator.clipboard.writeText(textToShare);
     setToast({message: `Copied your site's live URL`, type: 'success'});
    } catch (error) {
      logError(error, {context:'issues with share'})
    }

    // Try using the Web Share API
    if (navigator.share) {
      try {
        await navigator.share({
          text: textToShare,
        });
      } catch (error) {
        logError(error, {context:'issues with share'})
      }
    }
  }, [share, setToast]);

  return (
    <div
      onClick={handleShare}
      className="cursor-pointer p-2 bg-[var(--light)] animate-pulse text-xs rounded hover:animate-none text-[var(--black)] flex items-center gap-2"
    >
      Share <TbWorldShare className='text-xl'/>
    </div>
  );
};