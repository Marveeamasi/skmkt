'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { KnownError, MessageType } from '@/types';
import { RxEyeOpen } from 'react-icons/rx';
import { LuEyeClosed } from 'react-icons/lu';

interface Message {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface FieldErrors {
  password?: string;
  confirmPassword?: string;
}

const ResetPasswordSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Confirm password must be at least 8 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const backgroundImages = [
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
  '/bg/cooking.webp',
  '/bg/space.webp',
  '/bg/installation.webp',
  '/bg/jewelries.webp',
  '/bg/makeup.webp',
  '/bg/devices.webp',
  '/bg/game.webp',
];

export default function ResetPasswordForm() {
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [message, setMessage] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<{ [key: string]: boolean }>({ password: false, confirmPassword: false });
  const [currentStep, setCurrentStep] = useState<string>('Reset Password');
  const [showPassword, setShowPassword] = useState(false);
  const [showCPassword, setShowCPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') || '';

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

  // Real-time validation for fields
  const validateField = (field: string, value: string) => {
    setTouchedFields((prev) => ({ ...prev, [field]: true }));
    const data = { password, confirmPassword, [field]: value };
    const result = ResetPasswordSchema.safeParse(data);

    if (!result.success) {
      const errors = result.error.issues.reduce((acc: FieldErrors, issue) => {
        const fieldName = issue.path[0] as keyof FieldErrors;
        if (touchedFields[fieldName] || fieldName === field) {
          acc[fieldName] = issue.message;
        }
        return acc;
      }, {});
      setFieldErrors(errors);
    } else {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field as keyof FieldErrors];
        if (field === 'password' || field === 'confirmPassword') {
          delete newErrors.confirmPassword;
          delete newErrors.password;
        }
        return newErrors;
      });
    }
  };

  // Handle input change with validation
  const handleInputChange = (field: string, value: string) => {
    if (field === 'password') setPassword(value);
    if (field === 'confirmPassword') setConfirmPassword(value);
    validateField(field, value);
  };

  // Handle password reset
  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    setCurrentStep('Validating...');

    try {
      // Validate inputs
      const result = ResetPasswordSchema.safeParse({ password, confirmPassword });
      if (!result.success) {
        throw { type: 'warning', message: result.error.issues[0].message } as KnownError;
      }

      // Check if user exists
      setCurrentStep('Checking user...');
      if (!email) {
        throw { type: 'error', message: 'Email not provided. Please verify OTP again.' } as KnownError;
      }
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id, email')
        .eq('email', email)
        .single();

      if (userError || !user) {
        throw { type: 'error', message: 'No account found with this email' } as KnownError;
      }

      // Verify active session
      setCurrentStep('Verifying session...');
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      if (authError || !authUser || authUser.email !== email) {
        throw { type: 'error', message: 'No active user session. Please log in or verify OTP again.' } as KnownError;
      }

      // Update password with Supabase
      setCurrentStep('Saving password...');
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        throw { type: 'error', message: updateError.message || 'Failed to reset password' } as KnownError;
      }

      setCurrentStep('Redirecting...');
      setMessage({
        type: 'success',
        message: 'Password reset successful! Redirecting to login...',
      });

      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (error: unknown) {
      console.log(error, { context: 'ResetPasswordForm', email });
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
      setCurrentStep('Reset Password');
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

      {/* Reset Password Form */}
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
          </div> Reset Password
        </h2>
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div className="w-full h-12 flex items-center p-4 mt-1 gap-2 text-sm bg-[var(--light)] rounded-lg relative">
            <label
              htmlFor="password"
              className="text-sm font-medium text-[var(--black)]"
            >
              New:
            </label>
            <input
              id="password"
               type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              placeholder="Enter new password"
              className="w-full outline-none bg-transparent"
              disabled={isLoading}
            />
            <button
                                      type="button"
                                      onClick={() => setShowPassword((prev) => !prev)}
                                      className="absolute right-3 text-[var(--black)]"
                                      tabIndex={-1}
                                    >
                                      <AnimatePresence mode="wait" initial={false}>
                                        {showPassword ? (
                                          <motion.span
                                            key="closed"
                                            initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                            exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                                            transition={{ duration: 0.25, ease: "easeInOut" }}
                                          >
                                            <LuEyeClosed size={20} />
                                          </motion.span>
                                        ) : (
                                          <motion.span
                                            key="open"
                                            initial={{ opacity: 0, rotate: 90, scale: 0.6 }}
                                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                            exit={{ opacity: 0, rotate: -90, scale: 0.6 }}
                                            transition={{ duration: 0.25, ease: "easeInOut" }}
                                          >
                                            <RxEyeOpen size={20} />
                                          </motion.span>
                                        )}
                                      </AnimatePresence>
                                    </button>
          </div>
          {fieldErrors.password && touchedFields.password && (
            <p className="text-sm text-[var(--danger)] -mt-3">{fieldErrors.password}</p>
          )}
          <div className="w-full h-12 flex items-center p-4 mt-1 gap-2 text-sm bg-[var(--light)] rounded-lg relative">
            <label
              htmlFor="confirmPassword"
              className="text-sm font-medium text-[var(--black)]"
            >
              Confirm:
            </label>
            <input
              id="confirmPassword"
              type={showCPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
              placeholder="Confirm new password"
              className="w-full outline-none bg-transparent"
              disabled={isLoading}
            />
                   <button
                                      type="button"
                                      onClick={() => setShowCPassword((prev) => !prev)}
                                      className="absolute right-3 text-[var(--black)]"
                                      tabIndex={-1}
                                    >
                                      <AnimatePresence mode="wait" initial={false}>
                                        {showCPassword ? (
                                          <motion.span
                                            key="closed"
                                            initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                            exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                                            transition={{ duration: 0.25, ease: "easeInOut" }}
                                          >
                                            <LuEyeClosed size={20} />
                                          </motion.span>
                                        ) : (
                                          <motion.span
                                            key="open"
                                            initial={{ opacity: 0, rotate: 90, scale: 0.6 }}
                                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                                            exit={{ opacity: 0, rotate: -90, scale: 0.6 }}
                                            transition={{ duration: 0.25, ease: "easeInOut" }}
                                          >
                                            <RxEyeOpen size={20} />
                                          </motion.span>
                                        )}
                                      </AnimatePresence>
                                    </button>
          </div>
          {fieldErrors.confirmPassword && touchedFields.confirmPassword && (
            <p className="text-sm text-[var(--danger)] -mt-3">{fieldErrors.confirmPassword}</p>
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
                  href="/login"
                  className="mt-2 inline-block text-sm text-[var(--primary)] hover:underline"
                >
                  Go to Login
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