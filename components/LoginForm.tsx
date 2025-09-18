'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { KnownError, MessageType } from '@/types';
import { useUser } from '@/context/UserContext';
import { LuEyeClosed } from "react-icons/lu";
import { RxEyeOpen } from "react-icons/rx";
import { rateLimitThis } from '@/utils/rateLimitThis';
import { logError } from '@/utils/logError';

interface Message {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface FieldErrors {
  email?: string;
  password?: string;
}

const LoginSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

// Background images
const backgroundImages = [
  '/bg/barbing.webp',
  '/bg/cooking.webp',
  '/bg/space.webp',
  '/bg/carpenter.webp',
  '/bg/cleaning.webp',
  '/bg/clothes.webp',
  '/bg/delivery.webp',
  '/bg/devices.webp',
  '/bg/game.webp',
  '/bg/installation.webp',
  '/bg/jewelries.webp',
  '/bg/makeup.webp',
  '/bg/order.webp',
  '/bg/painting.webp',
  '/bg/phones.webp',
  '/bg/rent.webp',
  '/bg/repair.webp',
  '/bg/shoes.webp',
];

export default function LoginForm() {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [message, setMessage] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<{ [key: string]: boolean }>({ email: false, password: false });
  const [currentStep, setCurrentStep] = useState<string>('Login');
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { login } = useUser();
  const searchParams = useSearchParams();

  const queryEntries = Array.from(searchParams.entries());

  // NEW: Pre-fill email from 'to' query parameter if present
  useEffect(() => {
    const emailFromQuery = searchParams.get('to');
    if (emailFromQuery) {
      const decodedEmail = decodeURIComponent(emailFromQuery);
      setEmail(decodedEmail);
      setTouchedFields((prev) => ({ ...prev, email: true }));
    }
  }, [searchParams]);

  // Background image transition
  useEffect(() => {
    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setImageIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
        setIsFading(false);
      }, 500); // Matches transition duration
    }, 5000); // Matches RegisterForm timing

    return () => clearInterval(interval);
  }, []);

  // Real-time validation for individual fields
  const validateField = (field: string, value: string) => {
    const partialSchema = LoginSchema.shape[field as keyof typeof LoginSchema.shape];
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

  // Handle input changes with validation
  const handleInputChange = (field: string, value: string) => {
    if (field === 'email') setEmail(value);
    if (field === 'password') setPassword(value);
    validateField(field, value);
  };

  // Extract redirect key/value safely
  let redirectKey: string | null = null;
  let redirectValue: string | null = null;

  if (searchParams.has('to')) {
    // Special case → verified email redirect should go to '/'
    redirectKey = 'to';
    redirectValue = null;
  } else if (queryEntries.length > 0) {
    redirectKey = queryEntries[0][0];
    redirectValue = decodeURIComponent(queryEntries[0][1]);
  }

  // Handle login
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    rateLimitThis(1, 5000, `Logging in user`);
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    setCurrentStep('Logging in...');

    try {
      // Validate all inputs
      const result = LoginSchema.safeParse({ email, password });
      if (!result.success) {
        throw { type: 'warning', message: result.error.issues[0].message } as KnownError;
      }

      // Authenticate with Supabase
      setCurrentStep('Authenticating...');
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError || !authData.user) {
        throw { type: 'error', message: authError?.message || 'Invalid email or password' } as KnownError;
      }

      // NEW: Check if email is verified by ensuring OTP is null
      setCurrentStep('Verifying email status...');
      const { data: userDatao, error: userErroro } = await supabase
        .from('users')
        .select('id, email, otp')
        .eq('id', authData.user.id)
        .single();

      if (userErroro || !userDatao) {
        throw { type: 'error', message: 'Failed to fetch user data' } as KnownError;
      }

      // NEW: Check if OTP is not null or empty
      if (userDatao.otp !== null && userDatao.otp !== '') {
        throw { type: 'error', message: 'This email is not verified. Please verify your email to login.' } as KnownError;
      }

      // Fetch user data from users table
      setCurrentStep('Fetching user data...');
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (userError || !userData) {
        throw { type: 'error', message: 'Failed to fetch user data' } as KnownError;
      }

      // Store user in context
      login(userData);

      setCurrentStep('Redirecting...');
      setMessage({
        type: 'success',
        message: `Login successful! Redirecting to ${redirectKey ?? 'Market Updates'}`,
      });

      setTimeout(() => {
        if (redirectKey === 'to') {
          router.push('/'); // Always homepage for "to"
        } else if (redirectKey || redirectValue) {
          router.push(`/${redirectKey}${redirectValue ? `/${encodeURIComponent(redirectValue)}` : ''}`);
        } else {
          router.push('/');
        }
      }, 2000);
    } catch (error: unknown) {
      logError(error, { context: 'LoginForm', email });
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
      setCurrentStep('Login');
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

      {/* Login Form */}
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
          </div> Login to Skwermkt
        </h2>
        <form onSubmit={handleLogin} className="space-y-4">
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
          <div className="w-full h-12 flex items-center p-4 mt-1 gap-2 text-sm bg-[var(--light)] rounded-lg relative">
            <label
              htmlFor="password"
              className="text-sm font-medium text-[var(--black)]"
            >
              Password:
            </label>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              placeholder="Enter your password"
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
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-0 h-12 text-md font-bold cursor-pointer text-[var(--white)] bg-[var(--primary)] rounded-lg transition-all duration-300 ease-linear hover:bg-opacity-90 ${isLoading ? 'opacity-50 cursor-not-allowed' : ''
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
            className="mt-4 bg-[var(--white)]"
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
                  href={
                    redirectKey === 'to'
                      ? '/'
                      : !redirectKey && !redirectValue
                        ? '/'
                        : `/${redirectKey}${redirectValue ? `/${redirectValue}` : ''}`
                  }
                  className="mt-2 inline-block text-sm text-[var(--primary)] hover:underline"
                >
                  Go to {redirectKey === 'to' ? 'Home' : redirectKey ?? 'Market Updates'}
                </Link>
              </div>
            ) : (
              <div
                className={`p-4 rounded-lg text-center ${message.type === 'error'
                  ? 'bg-[var(--danger)50] text-[var(--danger)]'
                  : 'bg-[var(--accent)50] text-[var(--accent)]'
                  }`}
              >
                <p className="text-sm">{message.message}</p>
              </div>
            )}
          </motion.div>
        )}
        <p className="mt-4 text-center text-sm">
          Don’t have an account?{' '}
          <Link href="/register" className="text-[var(--primary)] hover:underline">
            Register
          </Link>
          <span className="mx-2">|</span>
          <Link href="/forgot-password" className="text-[var(--primary)] hover:underline">
            Forgot Password?
          </Link>
        </p>
      </motion.div>
    </>
  );
}
