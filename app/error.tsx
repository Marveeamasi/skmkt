'use client'; // Required for Client Component

import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { logError } from '../utils/logger';
import { MdOutlineScubaDiving, MdOutlineWifiTetheringErrorRounded } from 'react-icons/md';
import { PiWifiX } from 'react-icons/pi';

// Define TypeScript interface for props
interface ErrorProps {
  error: Error & { digest?: string }; // Next.js adds a digest property
  reset: () => void; // Function to retry rendering
}

export default function Error({ error, reset }: ErrorProps) {
  const router = useRouter();

  useEffect(() => {
    // Log error to Supabase for monitoring
    logError(error, {
      component: 'ErrorPage',
      digest: error.digest,
      timestamp: new Date().toISOString(),
    });
  }, [error]);

  // Array of 20 high-value tips for creating irresistible offers on Sqwermkt
  const offerTips = [
    "Use 4 to 8 high quality images to showcase your offer’s best features, like a phone’s you want to sell out or hair style you can do, just anything at all.",
    "Craft a catchy title that highlights the unique value of your offer, more like 'Premium Haircut with Free Beard Trim.'",
    "Set a competitive price that reflects the value and encourages customers to reach out.",
    "Include a clear location in your offer to attract nearby customers searching for local services or products.",
    'Write a concise description that explains why your offer is a "must have", focusing on customer benefits.',
    "Customize your brand page’s hero banner with vibrant visuals to make a strong first impression.",
    "Choose fonts that align with your brand’s personality to make your page stand out and feel professional.",
    "Offer a limited time discount to create urgency and prompt customers to chat you up quickly.",
    "Highlight customer testimonials in your description to build trust and credibility.",
    "Leverage the free customization tools to align your page’s colors with your brand identity.",
    "Ensure to add relivant social link formats for your whatsapp, linkedin, and so on, to take customers right to you",
    "Experiment with different layouts on your brand page to find what showcases your offer best.",
    "Add a short video to your offer to demonstrate your product or service in action.",
    "Bundle related products or services, like a phone with a free case, to increase perceived value.",
    "Clearly state the currency in your offer to avoid confusion for international or local customers.",
    "Add a personal touch in your description, like your story as a vendor, to connect with customers.",
    "We already optimize your images for fast loading to ensure customers see your offer without delays. But ensure to use quality images.",
    "Use a clean, simple layout to make your offer easy to scan and visually appealing.",
    "Include a specific call to action, like 'Chat now to book!' to encourage immediate inquiries, adding the neccessary links to you socials",
    "Rotate your offer’s images regularly to keep your brand page fresh and engaging.",
    "Offer a small freebie, like a discount code for first time buyers, to entice customer inquiries.",
  ];

  // Select a random tip
  const randomTip = useMemo(() => {
    return offerTips[Math.floor(Math.random() * offerTips.length)];
  }, []);

  return (
    <div className="flex flex-col items-center poppins justify-center min-h-screen max-w-7xl mx-auto dark:bg-[#000000ef] dark:bg-blend-darken px-4 bg-[url('/bg/errorbg.webp')] bg-cover bg-center">
      <div className="text-center p-8 max-w-lg border border-[var(--light)] rounded-xl bg-[var(--white)]">
        {/* Error Message */}
        <h2 className="text-2xl font-bold text-[var(--black)] mb-3">
         Whoops!, An Error Occurred
        </h2>
        <p className="text-[var(--dark)] mb-6 text-sm">
          Skwermkt is looking into it! Try again or ensure you have a stable internet connection.
        </p>

        {/* Action Buttons */}
        <div className="flex justify-center gap-3 mb-6">
          <button
            onClick={reset}
            className="bg-[var(--primary)] text-[var(--white)] px-5 py-2 rounded-full hover:bg-[var(--accent)] transition-colors text-sm font-medium"
            aria-label="Try again"
          >
            Try Again
          </button>
          <button
            onClick={() => router.back()}
            className="bg-[var(--secondary)] text-[var(--black)] px-5 py-2 rounded-full hover:bg-[var(--dark)] hover:text-[var(--white)] transition-colors text-sm font-medium"
            aria-label="Go back"
          >
            Go Back
          </button>
        </div>

        {/* Single Random Tip */}
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-[var(--dark)] mb-2">
            What's good
          </h3>
          <div className="p-3 border-2 border-[var(--secondary)] rounded-lg">
            <p className="text-[var(--primary)] text-sm">{randomTip}</p>
          </div>
        </div>
           {/* Error Image */}
        <MdOutlineScubaDiving className='text-5xl mx-auto text-[var(--dark)]'/>

      </div>

      {/* Footer Note */}
      <p className="mt-4 text-xs dark:text-[var(--dark)]">
        Need help? Contact our{' '}
        <a
          href={`mailto:skwermkt@gmail.com`}
          className="dark:text-[var(--primary)] text-white font-semibold hover:underline"
          aria-label="Contact support"
        >
          support team
        </a>.
      </p>
    </div>
  );
}