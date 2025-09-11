"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const words: string[] = [
  "Help?",
  "Info!",
  "See docs",
  "Learn more",
  "Features",
  "How it works?",
  "Get started",
  "What’s in it?",
  "Explore app",
  "How to use",
];

const InfoMenu = () => {
  const [index, setIndex] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Link
      href="/info"
      className="text-xs manrope text-[var(--black)] transition-opacity duration-500 py-1 px-2 rounded-xl bg-[var(--light)]"
    >
      {words[index]}
    </Link>
  );
};

export default InfoMenu;
