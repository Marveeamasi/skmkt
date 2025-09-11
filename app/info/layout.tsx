import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Info - SkwerMkt',
  description: 'Empowering everyone to build, sell, and buy with ease',
};

export default function NeedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}