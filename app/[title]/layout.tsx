import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Brand web page - SkwerMkt',
  description: 'My official web site',
};

export default function NeedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}