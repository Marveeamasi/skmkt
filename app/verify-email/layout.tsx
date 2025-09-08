import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Verify OTP - SkwerMkt',
  description: 'Verify the OTP sent to your email to reset your SkwerMkt password and regain access to your account.',
  keywords: ['SkwerMkt', 'verify OTP', 'password reset', 'account recovery', 'marketplace'],
  openGraph: {
    title: 'Verify OTP - SkwerMkt',
    description: 'Enter the OTP sent to your email to reset your SkwerMkt password.',
    url: 'https://skwermkt.com/verify-otp',
    siteName: 'SkwerMkt',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Verify OTP - SkwerMkt',
    description: 'Verify your OTP to reset your password and access SkwerMkt.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ForgotPassLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}