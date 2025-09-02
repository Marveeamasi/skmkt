import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Verifying email - SkwerMkt',
  description: 'Verifying your email to skwermrk and get started',
};

export default function VerifyEmailLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}