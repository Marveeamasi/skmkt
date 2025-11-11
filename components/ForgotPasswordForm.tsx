'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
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
}

const ForgotPasswordSchema = z.object({
  email: z.email('Invalid email address'),
});

// Background images
const backgroundImages = [
  '/bg/installation.webp',
  '/bg/jewelries.webp',
  '/bg/makeup.webp',
  '/bg/order.webp',
  '/bg/painting.webp',
  '/bg/phones.webp',
  '/bg/rent.webp',
   '/bg/repair.webp',
  '/bg/shoes.webp',
  '/bg/barbing.webp',
  '/bg/cooking.webp',
  '/bg/space.webp',
  '/bg/carpenter.webp',
  '/bg/cleaning.webp',
  '/bg/clothes.webp',
  '/bg/delivery.webp',
  '/bg/devices.webp',
  '/bg/game.webp',
];

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState<string>('');
  const [message, setMessage] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<{ [key: string]: boolean }>({ email: false });
  const [currentStep, setCurrentStep] = useState<string>('Send OTP');
  const router = useRouter();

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

  // Real-time validation for email
  const validateField = (field: string, value: string) => {
    const partialSchema = ForgotPasswordSchema.shape[field as keyof typeof ForgotPasswordSchema.shape];
    const result = partialSchema.safeParse(value);
    setTouchedFields((prev) => ({ ...prev, [field]: true }));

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
    validateField(field, value);
  };

  // Generate 6-digit OTP
  const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // Handle forgot password
  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    rateLimitThis(1, 5000, `forgot password`);
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    setCurrentStep('Sending OTP...');

    try {
      // Validate email
      const result = ForgotPasswordSchema.safeParse({ email });
      if (!result.success) {
        throw { type: 'warning', message: result.error.issues[0].message } as KnownError;
      }

      // Check if user exists
      setCurrentStep('Checking user...');
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id, email')
        .eq('email', email)
        .single();

      if (userError || !user) {
        throw { type: 'error', message: 'No account found with this email' } as KnownError;
      }

      // Generate and store OTP
      const otp = generateOtp();
      setCurrentStep('Storing OTP...');
      const { error: updateError } = await supabase
        .from('users')
        .update({ otp, updatedat: new Date().toISOString() })
        .eq('email', email);

      if (updateError) {
        throw { type: 'error', message: 'Failed to store OTP' } as KnownError;
      }

      // Send OTP email (mimicking RegisterForm.tsx)
      setCurrentStep('Sending email...');
      const emailText = `Your OTP for resetting your SkwerMkt password is ${otp}. Enter it at ${process.env.NEXT_PUBLIC_APP_URL}/verify-otp to proceed. If you didn't request this, ignore this email.`;
      const emailHtml = `<div style="font-family: Arial, sans-serif; padding: 20px;">
        <h1>Password Reset OTP</h1>
        <p>Your OTP for resetting your SkwerMkt password is <strong>${otp}</strong>.</p>
        <p>Enter it at ${process.env.NEXT_PUBLIC_APP_URL}/verify-otp to proceed. If you didn't request this, ignore this email.</p>
        <p>Best regards,<br>Skwermkt Team</p>
      </div>`;

      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          subject: 'SkwerMkt Password Reset OTP',
          text: emailText,
          html: emailHtml,
          priority: 'critical'
        }),
      });

      if (!response.ok) {
        logError(new Error('Failed to send OTP email'), { context: 'ForgotPasswordForm', action: 'send_email' });
      }

      setCurrentStep('Redirecting...');
      setMessage({
        type: 'success',
        message: 'OTP sent to your email! Redirecting to verify OTP...',
      });

      // Redirect to verify-otp after 2 seconds
      setTimeout(() => {
        router.push('/verify-otp');
      }, 2000);
    } catch (error: unknown) {
      logError(error, { context: 'ForgotPasswordForm', email });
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
      setCurrentStep('Send OTP');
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

      {/* Forgot Password Form */}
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
          </div> Reset Your Password
        </h2>
        <form onSubmit={handleForgotPassword} className="space-y-4">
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
            <p className="text-sm text-[var(--danger)] -mt-3">{fieldErrors.email}</p>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-0 h-12 text-md font-bold cursor-pointer text-[var(--white)] bg-[var(--primary)] rounded-lg transition-all duration-300 ease-linear hover:bg-opacity-90 ${
              isLoading ? 'opacity-50 cursor-not-allowed' : ''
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
                  href="/verify-otp"
                  className="mt-2 inline-block text-sm text-[var(--primary)] hover:underline"
                >
                  Verify OTP
                </Link>
              </div>
            ) : (
              <div
                className={`p-4 rounded-lg text-center ${
                  message.type === 'error'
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