import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Brand - SkwerMkt',
  description: 'Visit and patronise brands',
};

export default function BrandLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}