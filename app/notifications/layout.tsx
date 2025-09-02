import type { Metadata } from "next";
import "../globals.css";
import React from "react";

export const metadata: Metadata = {
  title: 'Notifications - SkwerMkt',
  description: 'All your updates, chats, and notifications in one place',
};

export default function NotificationLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <section>{children}</section>
}