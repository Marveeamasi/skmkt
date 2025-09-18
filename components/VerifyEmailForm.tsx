'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { KnownError, MessageType } from '@/types';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { logError } from '@/utils/logError';

interface Message {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface FieldErrors {
  email?: string;
  otp?: string;
}

const VerifyEmailSchema = z.object({
  email: z.email('Invalid email address'),
  otp: z.string().min(6, 'OTP must be at least 6 characters'),
});

const backgroundImages = [
  '/bg/cooking.webp',
  '/bg/space.webp',
  '/bg/installation.webp',
  '/bg/jewelries.webp',
  '/bg/makeup.webp',
  '/bg/devices.webp',
  '/bg/game.webp',
  '/bg/order.webp',
  '/bg/painting.webp',
  '/bg/carpenter.webp',
  '/bg/cleaning.webp',
  '/bg/clothes.webp',
  '/bg/delivery.webp',
  '/bg/phones.webp',
  '/bg/rent.webp',
  '/bg/repair.webp',
  '/bg/shoes.webp',
  '/bg/barbing.webp',
];

export default function VerifyEmailForm() {
  const [email, setEmail] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [message, setMessage] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<{ [key: string]: boolean }>({ email: false, otp: false });
  const [currentStep, setCurrentStep] = useState<string>('Verify Email');
  const router = useRouter();
  const searchParams = useSearchParams();

  // Background image transition
  useEffect(() => {
    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setImageIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
        setIsFading(false);
      }, 500);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Pre-fill email from query parameter
  useEffect(() => {
    const emailFromQuery = searchParams.get('to');
    if (emailFromQuery) {
      const decodedEmail = decodeURIComponent(emailFromQuery);
      setEmail(decodedEmail);
      setTouchedFields((prev) => ({ ...prev, email: true }));
    }
  }, [searchParams]);

  // Real-time validation for fields
  const validateField = (field: string, value: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const partialSchema = VerifyEmailSchema.shape[field as keyof typeof VerifyEmailSchema.shape];
    const result = partialSchema.safeParse(value);

    if (!result.success && touchedFields[field]) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: result.error.issues[0].message,
      }));
    } else {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field as keyof FieldErrors];
        return newErrors;
      });
    }
  };

  // Handle input change with validation
  const handleInputChange = (field: string, value: string) => {
    if (field === 'email') setEmail(value);
    if (field === 'otp') setOtp(value);
    validateField(field, value);
  };

  // Handle OTP verification
  const handleVerifyEmail = async (e: React.FormEvent<HTMLFormElement>) => {
    rateLimitThis(1, 5000, `verify email`);
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    setCurrentStep('Verifying Email...');

    try {
      // Validate inputs
      const result = VerifyEmailSchema.safeParse({ email, otp });
      if (!result.success) {
        throw { type: 'warning', message: result.error.issues[0].message } as KnownError;
      }

      // Check OTP in users table
      setCurrentStep('Checking Email...');
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id, email, otp')
        .eq('email', email)
        .single();

      if (userError || !user) {
        throw { type: 'error', message: 'No account found with this email' } as KnownError;
      }

      if (user.otp !== otp) {
        throw { type: 'error', message: 'Invalid OTP' } as KnownError;
      }

      // Clear OTP from users table
      setCurrentStep('A moment...');
      const { error: updateError } = await supabase
        .from('users')
        .update({ otp: null, updatedat: new Date().toISOString() })
        .eq('email', email);

      if (updateError) {
        throw { type: 'error', message: 'Failed to update profile' } as KnownError;
      }

      setCurrentStep('Redirecting...');
      setMessage({
        type: 'success',
        message: 'Email verified! Redirecting to login...',
      });

      // Redirect to reset-password with email query parameter
      setTimeout(() => {
        router.push(`/login?to=${encodeURIComponent(email)}`);
      }, 2000);
    } catch (error: unknown) {
      logError(error, { context: 'VerifyEmailForm', email, otp });
      const allowedTypes: MessageType[] = ['success', 'error', 'warning'];
      if (typeof error === 'object' && error !== null && ('type' in error || 'message' in error)) {
        const type: MessageType = allowedTypes.includes((error as KnownError).type as MessageType)
          ? ((error as KnownError).type as MessageType)
          : 'error';
        setMessage({
          type,
          message: (error as KnownError).message || 'Something went wrong',
        });
      } else {
        setMessage({
          type: 'error',
          message: 'An unknown error occurred',
        });
      }
    } finally {
      setIsLoading(false);
      setCurrentStep('Verify OTP');
    }
  };

  return (
    <>
      {/* Background Image */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-opacity bg-blend-lighten dark:bg-blend-darken bg-[#ffffffa0] dark:bg-[#000000a0] duration-500 ease-in-out"
        style={{
          backgroundImage: `url(${backgroundImages[imageIndex]})`,
          opacity: isFading ? 0 : 1,
        }}
      />

      {/* Verify OTP Form */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md p-8 bg-[var(--white)] sm:rounded-lg max-sm:rounded-t-lg border border-[#88888830]"
      >
        <h2
          className="text-2xl font-bold text-center mb-6 flex w-full items-center justify-center"
        >
          <div className="flex max-sm:justify-center items-center">
            <Image width={50} height={50} className="w-7 h-auto" src="/logo.svg" alt="logo" />
          </div> Verify Email
        </h2>
        <form onSubmit={handleVerifyEmail} className="space-y-4">
          <div className="w-full h-12 flex items-center p-4 mt-1 gap-2 text-sm bg-[var(--light)] rounded-lg">
            <label
              htmlFor="email"
              className="text-sm font-medium text-[var(--black)]"
            >
              Email:
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              placeholder="Enter your email"
              className="w-full outline-none bg-transparent"
              disabled={isLoading}
            />
          </div>
          {fieldErrors.email && touchedFields.email && (
            <p className="text-sm text-[var(--accent)] -mt-3">{fieldErrors.email}</p>
          )}
          <div className="w-full h-12 flex items-center p-4 mt-1 gap-2 text-sm bg-[var(--light)] rounded-lg">
            <label
              htmlFor="otp"
              className="text-sm font-medium text-[var(--black)]"
            >
              OTP:
            </label>
            <input
              id="otp"
              type="text"
              value={otp}
              onChange={(e) => handleInputChange('otp', e.target.value)}
              placeholder="Enter OTP"
              className="w-full outline-none bg-transparent"
              disabled={isLoading}
            />
          </div>
          {fieldErrors.otp && touchedFields.otp && (
            <p className="text-sm text-[var(--danger)] -mt-3">{fieldErrors.otp}</p>
          )}
          <button
            type="submit"
            disabled={isLoading || Object.keys(fieldErrors).length > 0}
            className={`w-full py-0 h-12 text-md font-bold cursor-pointer text-[var(--white)] bg-[var(--primary)] rounded-lg transition-all duration-300 ease-linear hover:bg-opacity-90 ${(isLoading || Object.keys(fieldErrors).length > 0) ? 'opacity-50 cursor-not-allowed' : ''
              }`}
          >
            {currentStep}
          </button>
        </form>
        {message && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="mt-4"
          >
            {message.type === 'success' ? (
              <div className="p-4 bg-[var(--white)] rounded-lg shadow-md text-center">
                <h3
                  className="text-lg text-center font-semibold text-[var(--primary)]"
                  style={{ fontFamily: 'Geist Sans, sans-serif' }}
                >
                  Success!
                </h3>
                <p className="text-sm text-[var(--black)]">{message.message}</p>
                <Link
                  href="/reset-password"
                  className="mt-2 inline-block text-sm text-[var(--primary)] hover:underline"
                >
                  Reset Password
                </Link>
              </div>
            ) : (
              <div
                className={`p-4 rounded-lg text-center ${message.type === 'error'
                  ? 'bg-[var(--danger)36] text-[var(--danger)]'
                  : 'bg-[var(--accent)36] text-[var(--accent)]'
                  }`}
              >
                <p className="text-sm">{message.message}</p>
              </div>
            )}
          </motion.div>
        )}
        <p className="mt-4 text-center text-sm">
          Remember your password?{' '}
          <Link href="/login" className="text-[var(--primary)] hover:underline">
            Login
          </Link>
          <span className="mx-2">|</span>
          <Link href="/register" className="text-[var(--primary)] hover:underline">
            Register
          </Link>
        </p>
      </motion.div>
    </>
  );
}