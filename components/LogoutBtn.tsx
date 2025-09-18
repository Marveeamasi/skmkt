'use client';

import { useUser } from '@/context/UserContext';
import { logError } from '@/utils/logError';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface Toast {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface LogoutBtnProps {
  setToast: (toast: Toast | null) => void;
  redirect: string;
}

export default function LogoutBtn({ setToast, redirect }: LogoutBtnProps) {
  const { user, logout } = useUser();
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      await logout();
     setToast({ message: 'You have just logged out successfully', type: 'success' });
    } catch (error) {
     setToast({ message: 'Failed to log out. Please try again.', type: 'error' });
     logError(error, {context: `Failed to log out. Please try again.`});
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {user ? 
        <button
          onClick={handleLogout}
          className="flex items-center cursor-pointer justify-center gap-2 rounded-3xl bg-[var(--primary)] w-fit px-5 h-[34px] text-[var(--white)] text-sm font-semibold hover:opacity-[.75] transition-colors"
        >
          {isLoading ? (
            <>
               <Image src={'/loader.svg'} alt='loading' width={30} height={30} className='w-[30px] h-[30px]' />
            </>
          ) : (
            'Logout'
          )}
        </button>
        :
        <button
          onClick={() => router.push(`/login${redirect && `?${redirect}`}`)}
          className="flex items-center justify-center cursor-pointer gap-2 rounded-3xl bg-[var(--primary)] w-fit px-5 h-[34px] text-[var(--white)] text-sm font-semibold hover:opacity-[.75] transition-colors"
        >
          Login
        </button>
      }
    </>
  );
}