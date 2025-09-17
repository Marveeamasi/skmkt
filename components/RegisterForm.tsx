'use client';

import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { supabase } from '@/lib/supabase';
import { KnownError, MessageType } from '@/types';
import Dropdown from '@/components/DropDown';
import { RxEyeOpen } from 'react-icons/rx';
import { LuEyeClosed } from 'react-icons/lu';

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

const countries = [
  "country",
  "Nigeria",
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo (Congo-Brazzaville)",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic (Czechia)",
  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini (fmr. Swaziland)",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar (formerly Burma)",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Palestine State",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Timor-Leste",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe"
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

      // Insert welcome notification
      setCurrentStep('A moment...');
      const { error: notificationError } = await supabase.from('notifications').insert({
        userid: authData.user.id,
        type: 'welcome',
        message:
          `Welcome to Skwermkt — finally, a platform built for sellers, creators and everyone who wants to be found.

You now have a free website at skmkt.com/your-brandname that makes you look professional in seconds:

- Create your Brand Page: pick fonts, colors, hero images, and ready templates — no technical skills needed.
- Post OFFERS: list products or services with price, currency and location. Add up to 5 media files (images + optional short video) so buyers see exactly what you offer.
- Post NEEDS: tell the market what you want (price & location) and let brands come to you.
- Build LOYALISTS: users can “Patronize” (follow) your brand and get instant updates when you post.
- Engage & build trust with public comments, approvals/disapprovals and private chats.
- Get discovered: VIP/boosted offers appear in our Showcase which gets to everyones screen 24/7.

Quick start:
1. Create your Brand Page (takes <60s)
2. Post your first Offer or Need
3. Patronize brands you love to get instant alerts

You get full customization and visibility up front — enjoy it while your subscription period runs (**Just as low as 300 naira weekly or 1k montly, even when your sub expires, your offer and page will forever be up and going and still in use, just need to sub to add new items, and get insights**). Need help? Tap Help or reply to this notification and we’ll walk you through it.

Welcome aboard — people are already looking. Let’s get your first listing live!
`,
        createdat: new Date().toISOString(),
      });

      if (notificationError) {
        console.log(notificationError, { context: 'RegisterForm', action: 'insert_notification' });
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

— The Skwermkt Team`,
          html: `
  <div style="font-family: Arial, sans-serif; padding: 24px; background: #f9f9f9; color: #333;">
    <h1 style="color: #2c3e50;">Welcome, ${email.split('@')[0]} 🎉</h1>
    <p style="font-size: 16px; line-height: 1.6;">
      You’ve just unlocked <strong>Skwermkt</strong> — the platform made for you.  
      Finally, a place where your <strong>offers get seen</strong>, your <strong>needs get met</strong>,  
      and your brand has its own <strong>free home on the web</strong>.
    </p>
    <p style="font-size: 16px; line-height: 1.6;">
      Here’s what you can do right now:
      <ul>
        <li>✨ <strong>Create your free Brand Page:</strong> skmkt.com/your-brandname</li>
        <li>📢 Post offers & attract loyal customers</li>
        <li>🛒 Share your needs & let brands come to you</li>
      </ul>
    </p>
    <p>Your OTP for verifying your email is <strong>${otp}</strong>.</p>
        <p>Please <a href="${process.env.NEXT_PUBLIC_APP_URL}/verify-email?to=${email}">click here</a> to enter this OTP and complete your registration.</p>
        <p>If you didn't register, please ignore this email.</p>
    <p style="margin-top: 24px;">— The Skwermkt Team</p>
  </div>
  `
        }),

      });

      if (!emailResponse.ok) {
        console.log(new Error('Failed to send email'), { context: 'RegisterForm', action: 'send_email' });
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
      console.log(error, { context: 'RegisterForm', email, country });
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
                <p className="text-sm">{message.message}</p>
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
