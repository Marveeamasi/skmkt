import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Stakes - SkwerMkt',
  description: 'Strategies wisely, stake less and get exactly what you nee in the market',
};

export default function StakesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}