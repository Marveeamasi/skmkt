import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LuEyeClosed } from "react-icons/lu";
import { RxEyeOpen } from "react-icons/rx";
import { useUser } from "@/context/UserContext";
import { supabase } from "@/lib/supabase";
import { convertPriceII } from "@/utils/currencyConverter";
import { Toast, Wallet } from "@/types";
import { logError } from "@/utils/logError";
import TopUpBtn from "./TopUpBtn";
import { useRealtimeWalletQuery } from "@/hooks/useRealTimeWalletQuery";

interface BalanceDisplayProps {
  setToast: (toast: Toast | null) => void;
}

const BalanceDisplay = ({ setToast }: BalanceDisplayProps) => {
  const { user } = useUser();
  const [showBalance, setShowBalance] = useState(false);
  const [displayBalance, setDisplayBalance] = useState<string>("****");

const fetchWallet = useCallback(async (): Promise<Wallet | null> => {
    if (!user?.id) return null;
    const { data, error } = await supabase
      .from("wallets")
      .select("user_id, balance")
      .eq("user_id", user.id)
      .single();
    if (error) throw error;
    return data ?? null;
  }, [user?.id]);

  const { data: walletData, error: walletError } = useRealtimeWalletQuery<Wallet | null>(
    `wallet:${user?.id}`,
    fetchWallet,
    {
      enabled: !!user?.id,
      subscription: {
        table: "wallets",
        event: "UPDATE",
        filter: `user_id=eq.${user?.id}`,
      },
      // dedupingInterval is already set to 1000 inside the hook,
      // you can omit it here or keep a small value if you want.
      dedupingInterval: 1000,
    }
  );

  useEffect(() => {
    if (walletError) {
      logError(walletError, { context: "Error fetching wallet balance" });
      setToast({ message: "Error fetching wallet balance.", type: "error" });
    }
  }, [walletError, setToast]);

  useEffect(() => {
    const updateDisplayBalance = async () => {
      if (walletData?.balance !== undefined) {
        const formatted = await convertPriceII(walletData.balance, user?.country);
        setDisplayBalance(formatted);
      } else {
        setDisplayBalance("0.00");
      }
    };
    updateDisplayBalance();
  }, [walletData, user?.country]);


  return (
    <div className="flex items-center gap-5 px-5 rounded-lg mb-5">
      <div className="flex items-center gap-2">
        <span className="text-xl font-bold text-[var(--black)]">
          {showBalance ? displayBalance : "****"}
        </span>
        <button
          type="button"
          onClick={() => setShowBalance((prev) => !prev)}
          className="text-[var(--black)]"
          aria-label={showBalance ? "Hide balance" : "Show balance"}
        >
          <AnimatePresence mode="wait" initial={false}>
            {showBalance ? (
              <motion.span
                key="closed"
                initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <LuEyeClosed size={20} />
              </motion.span>
            ) : (
              <motion.span
                key="open"
                initial={{ opacity: 0, rotate: 90, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: -90, scale: 0.6 }}
                transition={{ duration: 0.25, ease: "easeInOut" }}
              >
                <RxEyeOpen size={20} />
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </div>
      {walletData && <TopUpBtn/>}
    </div>
  );
};

export default BalanceDisplay;