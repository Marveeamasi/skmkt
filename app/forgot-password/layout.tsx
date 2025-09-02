import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Forgot Password - SkwerMkt',
  description: 'Reset your SkwerMkt password to regain access to your account and continue connecting with customers.',
  keywords: ['SkwerMkt', 'forgot password', 'password reset', 'account recovery', 'marketplace'],
  openGraph: {
    title: 'Forgot Password - SkwerMkt',
    description: 'Reset your SkwerMkt password to access your brand page and services.',
    url: `${process.env.NEXT_PUBLIC_APP_URL}/forgot-password`,
    siteName: 'SkwerMkt',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Forgot Password - SkwerMkt',
    description: 'Reset your password to log in to SkwerMkt and manage your brand.',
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