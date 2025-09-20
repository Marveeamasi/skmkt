import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Customer - SkwerMkt',
  description: 'Write needs that will attract favorable offers',
};

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}