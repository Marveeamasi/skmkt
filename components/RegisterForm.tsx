'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { countries, KnownError, MessageType } from '@/types';
import Dropdown from '@/components/DropDown';
import { RxEyeOpen } from 'react-icons/rx';
import { LuEyeClosed } from 'react-icons/lu';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { logError } from '@/utils/logError';
import { emailToName } from '@/utils/charFormatter';

interface Message {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
}

interface FieldErrors {
  email?: string;
  password?: string;
  country?: string;
}

const RegisterSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  country: z.string().min(1, 'Please select a country').refine((val) => val !== 'country', 'Please select a valid country'),
});

// Background images
const backgroundImages = [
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
  '/bg/order.webp',
  '/bg/painting.webp',
  '/bg/carpenter.webp',
  '/bg/cleaning.webp',
  '/bg/clothes.webp',
  '/bg/delivery.webp',
  '/bg/devices.webp',
  '/bg/game.webp',
];

export default function RegisterForm() {
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [country, setCountry] = useState<string>('');
  const [message, setMessage] = useState<Message | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [imageIndex, setImageIndex] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [touchedFields, setTouchedFields] = useState<{ [key: string]: boolean }>({ email: false, password: false, country: false });
  const [currentStep, setCurrentStep] = useState<string>('Sign Up');
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  // Background image transition
  useEffect(() => {
    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setImageIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
        setIsFading(false);
      }, 1000);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  // Real-time validation for individual fields
  const validateField = (field: string, value: string) => {
    const partialSchema = RegisterSchema.shape[field as keyof typeof RegisterSchema.shape];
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
    if (field === 'country') setCountry(value);
    validateField(field, value);
  };

  // Generate 6-digit OTP
  const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // Handle registration
  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    rateLimitThis(1, 5000, `registering user`);
    e.preventDefault();
    setIsLoading(true);
    setMessage(null);
    setCurrentStep('Signing up...');

    try {
      // Validate all inputs
      const result = RegisterSchema.safeParse({ email, password, country });
      if (!result.success) {
        throw { type: 'warning', message: result.error.issues[0].message } as KnownError;
      }

      // Register user with Supabase Auth
      setCurrentStep('Authenticating...');
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError || !authData.user) {
        throw { type: 'error', message: authError?.message || 'Registration failed' } as KnownError;
      }

      const otp = generateOtp();

      // Insert user into users table
      setCurrentStep('Setting up DB...');
      const { error: userError } = await supabase.from('users').insert({
        id: authData.user.id,
        email,
        country,
        createdat: new Date().toISOString(),
        updatedat: new Date().toISOString(),
      });

      if (userError) {
        throw { type: 'error', message: 'Failed to save user data' } as KnownError;
      }

      const currency =
      country === 'Ghana' ? 'GHS' : country === 'South Africa' ? 'ZAR' : 'NGN';

      // Create wallet for the user
    const { error: walletError } = await supabase
      .from('wallets')
      .insert({
        user_id: authData.user.id,
        balance: 0,
        currency,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

    if (walletError) {
      throw { type: 'error', message: 'Failed to create user wallet' } as KnownError;
    }

      // Insert welcome notification
      setCurrentStep('A moment...');
      const { error: notificationError } = await supabase.from('notifications').insert({
        userid: authData.user.id,
        type: 'welcome',
        message:
          `Hey there! Welcome to Skwermkt — your free online shop is LIVE!

Your brand page: ${process.env.NEXT_PUBLIC_APP_URL}/[yourname]

Do this in 2 mins:
1. Tap your name above → edit your shop (add photo, colors, banner)
2. Post your first offer — buyers are already browsing!

People in Onitsha, Lagos, PH are searching RIGHT NOW.  
Be the first they see.

Need help? Just reply “Hi” here — I’ll guide you step by step.

Let’s get your first sale today!
— Skwermkt Team
`,
        createdat: new Date().toISOString(),
      });

      if (notificationError) {
        logError(notificationError, { context: 'RegisterForm', action: 'insert_notification' });
      }

      setCurrentStep('A moment...');
      const { error: updateError } = await supabase
        .from('users')
        .update({ otp, updatedat: new Date().toISOString() })
        .eq('id', authData.user.id);

      if (updateError) {
        throw { type: 'error', message: 'Failed to store OTP' } as KnownError;
      }

      // Send welcome email via API route
      setCurrentStep('Sending email...');
      const emailResponse = await fetch('/api/send-email', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          subject: '🎉 Welcome to Skwermkt — Where Your Brand Finally Belongs!',
          text: `Hi ${email.split('@')[0]}! 
Welcome to SkwerMkt! Your OTP for verifying your email is ${otp}. Please visit ${process.env.NEXT_PUBLIC_APP_URL}/verify-email?to=${email} to enter this OTP and verify your email. If you didn't register, please ignore this email. 

— The Skwermkt Hi ${emailToName(email)},
Your Skwermkt account is almost ready!
Verification Code: ${otp}
Tap to verify → ${process.env.NEXT_PUBLIC_APP_URL}/verify-email?to=${email}
This code expires in 10 minutes.
Not you? Ignore this email.
— Skwermkt Team`,
          html: `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #ffffff; color: #1a1a1a;">
  <div style="text-align: center; margin-bottom: 24px;">
    <img src="${process.env.NEXT_PUBLIC_APP_URL}/logo.svg" alt="Skwermkt" width="48" height="48" style="width: 48px; height: 48px;" />
  </div>

  <h1 style="font-size: 20px; font-weight: 600; color: #1a1a1a; margin: 0 0 16px; text-align: center;">
    Hi ${emailToName(email)}! Welcome to Skwermkt
  </h1>

  <p style="font-size: 15px; line-height: 1.6; color: #333; margin: 0 0 20px;">
    Your free online shop is ready — just verify your email to get started.
  </p>

  <div style="background: #f0f7ff; border: 2px dashed #0066cc; border-radius: 12px; padding: 16px; text-align: center; margin: 24px 0; font-weight: 600; font-size: 24px; letter-spacing: 4px; color: #0066cc;">
    ${otp}
  </div>

  <div style="text-align: center; margin: 24px 0;">
    <a href="${process.env.NEXT_PUBLIC_APP_URL}/verify-email?to=${email}"
       style="background: #0066cc; color: white; padding: 14px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 15px; display: inline-block;">
      Verify Email Now
    </a>
  </div>

  <p style="font-size: 13px; color: #666; text-align: center; margin: 24px 0 0;">
    Code expires in <strong>10 minutes</strong>.<br>
    Didn’t sign up? Just ignore this email.
  </p>

  <p style="font-size: 12px; color: #999; text-align: center; margin-top: 32px; line-height: 1.5;">
    — Skwermkt Team<br>
    <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color: #0066cc; text-decoration: none;">skwermkt.com</a>
  </p>
</div>
  `, 
  priority:'critical'
        }),

      });

      if (!emailResponse.ok) {
        logError(new Error('Failed to send email'), { context: 'RegisterForm', action: 'send_email' });
      }

      setCurrentStep('Redirecting...');
      setMessage({
        type: 'success',
        message: 'Registration successful! You are already there, just visit your mail to verify email account...',
      });

      // Redirect to login after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 5000);
    } catch (error: unknown) {
      logError(error, { context: 'RegisterForm', email, country });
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
      setCurrentStep('Sign Up');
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

      {/* Register Form */}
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
          </div> Sign Up to Skwermkt
        </h2>
        <form onSubmit={handleRegister} className="space-y-4">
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
          <div className="flex items-center w-full h-12 p-4 mt-1 text-sm bg-[var(--light)] rounded-lg gap-2">
            <Dropdown
              label="Select"
              options={countries}
              onSelect={(value: string) => handleInputChange('country', value)}
            />
            <input
              type="text"
              value={country || ''}
              readOnly
              placeholder="Country"
              className="flex-[1] h-full outline-none"
            />
          </div>
          {fieldErrors.country && touchedFields.country && (
            <p className="text-sm text-[var(--danger)] -mt-3">{fieldErrors.country}</p>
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
              type="submit"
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
              </div>
            ) : (
              <div
                className={`p-4 rounded-lg text-center ${message.type === 'error'
                  ? 'bg-[var(--danger)36] text-[var(--danger)]'
                  : 'bg-[var(--accent)36] text-[var(--accent)]'
                  }`}
              >
                <p className="text-sm">{message.type === 'warning'? '' : message.message}</p>
              </div>
            )}
          </motion.div>
        )}
        <p className="mt-4 text-center text-sm">
          Already have an account?{' '}
          <Link href="/login" className="text-[var(--primary)] hover:underline">
            Login
          </Link>
        </p>
      </motion.div>
    </>
  );
}
