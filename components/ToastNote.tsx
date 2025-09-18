'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Toast {
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastNoteProps {
  toast: Toast | null;
  setToast: (toast: Toast | null) => void;
}

const ToastNote = ({ toast, setToast }: ToastNoteProps) => {
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toast, setToast]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className={`fixed top-5 right-5 z-100 flex items-center p-4 rounded-lg shadow-md bg-[var(--white)] text-sm font-semibold max-w-xs ${
            toast.type === 'success'
              ? 'text-[var(--black)]'
              : toast.type === 'error'
              ? 'text-[var(--danger)]'
              : toast.type === 'info'?
              'text-[var(--black)]'
              :
              'text-[var(--accent)]'
          }`}
        >
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="ml-4 text-[var(--black)] text-xl hover:text-[var(--accent)]"
          >
            ×
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ToastNote;