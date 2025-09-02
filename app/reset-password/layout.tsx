import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Reset Password - SkwerMkt',
  description: 'Set a new password for your SkwerMkt account to regain access and continue connecting with customers.',
  keywords: ['SkwerMkt', 'reset password', 'password update', 'account recovery', 'marketplace'],
  openGraph: {
    title: 'Reset Password - SkwerMkt',
    description: 'Set a new password to access your SkwerMkt account and manage your brand.',
    url: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
    siteName: 'SkwerMkt',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Reset Password - SkwerMkt',
    description: 'Reset your password to log in to SkwerMkt and manage your brand.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ResetPassLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}