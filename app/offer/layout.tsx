import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'An offer - SkwerMkt',
  description: 'Here is an offer from your favorite brand',
};

export default function OfferLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}