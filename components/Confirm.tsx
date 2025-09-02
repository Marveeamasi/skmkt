"use client";

import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { useEffect } from "react";

interface ConfirmProps {
  isOpen: boolean;
  message?: string;
  onCancel: () => void;
  onContinue: () => void;
  loading: boolean;
}

export default function Confirm({
  isOpen,
  message = "Are you sure about this?",
  onCancel,
  onContinue,
  loading,
}: ConfirmProps) {
  // Prevent body scroll when dialog is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop with blur */}
          <motion.div
            className="absolute inset-0 bg-[var(--light)] backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onCancel}
          />

          {/* Dialog */}
          <motion.div
            className="relative bg-[var(--white)] rounded-lg shadow-xl p-6 max-w-sm w-full mx-4"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <p className="text-center text-[var(--dark)] text-lg mb-6">
              {message}
            </p>
            <div className="flex justify-between gap-4">
              <button
                onClick={onCancel}
                className="flex-1 py-2 px-4 bg-[var(--black)] text-[var(--white)] cursor-pointer rounded-xl hover:opacity-[.75] transition-all duration-300"
              >
                Cancel
              </button>
              <button
                onClick={onContinue}
                className="flex-1 py-2 px-4 border border-[var(--black)] text-[var(--black)] cursor-pointer flex items-center justify-center rounded-xl hover:opacity-[.75] transition-all duration-300"
              >
                Continue {loading && <Image src={'/loader.svg'} alt="loading" width={20} height={20}/>}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}