import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Sign Up to Skwermkt - Create Your Brand Page',
  description: 'Join Skwermkt to create your free, customizable brand page and connect with customers or post your needs to find the perfect services.',
  keywords: ['marketplace', 'brand page', 'business', 'services', 'needs'],
  openGraph: {
    title: 'Sign Up to Skwermkt',
    description: 'Create your free brand page on Skwermkt and start connecting with customers today!',
    url: `${process.env.NEXT_PUBLIC_APP_URL}/register`,
    type: 'website',
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}