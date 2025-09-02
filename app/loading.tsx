'use client'; // Required for Client Component

import { useMemo } from 'react';
import Image from 'next/image';

export default function Loader() {
  // Array of 20 high-value reasons encouraging small businesses to showcase online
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

  // Select a random reason
  const randomReason = useMemo(() => {
    return reasons[Math.floor(Math.random() * reasons.length)];
  }, [reasons]);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--secondary)] px-4">
      <div className="text-center p-8 max-w-lg bg-[var(--white)] rounded-xl shadow-md">
        {/* Loading Animation */}
        <div className="relative w-16 h-16 mx-auto mb-6">
          <Image
            src="/logo.webp" // Replace with your preferred spinner SVG or animation
            alt="Loading"
            width={64}
            height={64}
            className="animate-bounce"
          />
        </div>

        {/* Loading Message */}
        <h2 className="text-xl font-semibold text-[var(--black)] mb-3">
          Loading Your Experience...
        </h2>
        <p className="text-[var(--secondary)] mb-6 text-sm">
          We’re preparing something great for you!
        </p>

        {/* Encouraging Reason */}
        <div className="mt-6">
          <h3 className="text-lg font-medium text-[var(--black)] mb-2">
            What&apos;s good
          </h3>
          <div className="p-3 bg-[var(--white)] border border-[var(--secondary)] rounded-lg">
            <p className="text-[var(--black)] text-sm">{randomReason}</p>
          </div>
        </div>
      </div>
    </div>
  );
}