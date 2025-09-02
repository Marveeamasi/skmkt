import type { Metadata } from 'next';
import '../globals.css';
import React from 'react';

export const metadata: Metadata = {
  title: 'Login - SkwerMkt',
  description: 'Log in to SkwerMkt to access your brand page, connect with customers, and discover tailored services.',
  keywords: ['SkwerMkt', 'login', 'brand page', 'connect', 'services', 'marketplace'],
  openGraph: {
    title: 'Login to SkwerMkt',
    description: 'Access your SkwerMkt account to manage your brand and connect with customers.',
    url: `${process.env.NEXT_PUBLIC_APP_URL}/login`,
    siteName: 'SkwerMkt',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Login to SkwerMkt',
    description: 'Log in to manage your brand page and connect with customers on SkwerMkt.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>;
}