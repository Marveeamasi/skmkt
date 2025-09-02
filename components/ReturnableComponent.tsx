'use client'; // Required for Client Component

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

  const reasons = [
    "Reach customers beyond your local area by showcasing your shop online.",
    "Attract more buyers with a professional online presence for your products or services.",
    "Showcase your unique items to a global audience, 24/7, without extra costs.",
    "Increase sales by making it easy for customers to discover your offers online.",
    "Build trust with a polished brand page that highlights your shop’s story.",
    "Connect with customers directly through chat, turning interest into sales.",
    "Stand out from competitors by displaying your products with stunning visuals.",
    "Grow your customer base by offering exclusive online deals and promotions.",
    "Save time with an easy-to-use platform to manage and update your offers.",
    "Boost your shop’s visibility with a customized page that reflects your brand.",
    "Engage new customers by sharing your unique story and product details online.",
    "Increase repeat business by keeping your online offers fresh and exciting.",
    "Reach tech-savvy shoppers who prefer browsing offers online before buying.",
    "Expand your market by showcasing items to customers in different cities or countries.",
    "Gain credibility with a professional online presence that showcases customer reviews.",
    "Drive more foot traffic by promoting your local shop to an online audience.",
    "Simplify customer inquiries with a platform that encourages direct communication.",
    "Showcase seasonal or limited-time offers to create urgency and attract buyers.",
    "Build a loyal following by regularly updating your online shop with new items.",
    "Empower your small business to compete with bigger brands through online exposure.",
  ];

export default function ReturnableComponent() {

  const router = useRouter();
  const [networkStatus, setNetworkStatus] = useState<'checking' | 'good' | 'slow' | 'poor' | 'down'>('checking');
  const [latency, setLatency] = useState<number | null>(null);
  // Initialize with a default reason for SSR
  const [randomReason, setRandomReason] = useState(reasons[0]);

  // Select random reason only on client side
  useEffect(() => {
    setRandomReason(reasons[Math.floor(Math.random() * reasons.length)]);
  }, [reasons]);

  // Network status checker
  useEffect(() => {
    const updateNetworkStatus = async () => {
      if (!navigator.onLine) {
        setNetworkStatus('down');
        setLatency(null);
        return;
      }

      try {
        const startTime = performance.now();
        const response = await fetch('/api/ping', { method: 'HEAD' });
        if (!response.ok) {
          throw new Error('Ping failed');
        }
        const endTime = performance.now();
        const pingTime = endTime - startTime;
        setLatency(pingTime);

        if (pingTime > 1000) {
          setNetworkStatus('poor');
        } else if (pingTime > 500) {
          setNetworkStatus('slow');
        } else {
          setNetworkStatus('good');
        }
      } catch (error) {
        console.error('Network check failed:', error);
        setNetworkStatus('down');
        setLatency(null);
      }
    };

    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', () => {
      setNetworkStatus('down');
      setLatency(null);
    });

    const interval = setInterval(updateNetworkStatus, 30000);

    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', () => {
        setNetworkStatus('down');
        setLatency(null);
      });
      clearInterval(interval);
    };
  }, []);

  // Network status message
  const getNetworkMessage = () => {
    switch (networkStatus) {
      case 'down':
        return (
          <div className="text-[var(--accent)] bg-[var(--accent)30]">
            Network is down. Please check your internet connection and try again.
          </div>
        );
      case 'slow':
        return (
          <div className="text-[var(--accent)] bg-[var(--accent)30]">
            Network is slow. Latency: {latency ? `${latency.toFixed(0)}ms` : 'unknown'}. Content may take longer to load.
          </div>
        );
      case 'poor':
        return (
          <div className="text-[var(--accent)] bg-[var(--accent)30]">
            Network connection is poor. Latency: {latency ? `${latency.toFixed(0)}ms` : 'unknown'}. Some features may be limited.
          </div>
        );
      case 'checking':
        return (
          <div className="text-[var(--dark)] bg-[var(--dark)30]">
            Checking...
          </div>
        );
      case 'good':
        return (
          <div className="text-[var(--primary)] bg-[var(--primary)30]">
            Network is good. Latency: {latency ? `${latency.toFixed(0)}ms` : 'unknown'}.
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--secondary)] px-4">
      <div className="text-center p-8 max-w-lg bg-[var(--white)] rounded-xl shadow-md">
        <div className="mb-10 text-xs">{getNetworkMessage()}</div>
        <div className="relative w-16 h-16 mx-auto mb-6">
          <Image
            src="/logo.webp"
            alt="Loading"
            width={64}
            height={64}
            className="animate-bounce"
          />
        </div>
        <div className="mt-6">
          <h3 className="text-lg font-medium text-[var(--black)] mb-2">
            What&apos;s good
          </h3>
          <div className="p-3 bg-[var(--white)] border border-[var(--secondary)] rounded-lg">
            <p className="text-[var(--black)] text-sm" suppressHydrationWarning>
              {randomReason}
            </p>
          </div>
        </div>
        <button
          onClick={() => router.refresh()}
          className="bg-[var(--primary)] text-[var(--white)] px-5 rounded-xl w-fit h-10 cursor-pointer disabled:opacity-50"
          disabled={networkStatus === 'down'}
        >
          Continue
        </button>
      </div>
    </div>
  );
}