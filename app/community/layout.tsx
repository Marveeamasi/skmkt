import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Community - SkwerMkt',
  description: 'See all events, earnings, and success in one place',
};

export default function CommunityLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}