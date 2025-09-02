import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'A need - SkwerMkt',
  description: 'Here is a need from your favorite customer',
};

export default function NeedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}