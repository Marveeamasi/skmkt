"use client";

import { useState, useEffect, useCallback } from "react";
import { useUser } from "@/context/UserContext";
import { logError } from "@/utils/logError";
import { rateLimitThis } from "@/utils/rateLimitThis";
import ToastNote from "./ToastNote";
import { Toast } from "@/types";
import { supabase } from "@/lib/supabase";

interface PaystackPop {
  setup: (config: {
    key: string;
    email: string;
    amount: number;
    currency: string;
    metadata?: Record<string, string | number | boolean>;
    channels?: string[];
    onClose: () => void;
    callback: (response: { reference: string; status: string }) => void;
  }) => { openIframe: () => void };
}

declare global {
  interface Window {
    PaystackPop: PaystackPop;
  }
}

const TopUpPayment = () => {
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const { user } = useUser();

  const isNigeria = user?.country === "Nigeria";
 const currency =
  user?.country === "Ghana"
    ? "GHS"
    : user?.country === "South Africa"
    ? "ZAR"
    : "NGN"; 
  const minAmount = isNigeria ? 100 : 1;

  // Load Paystack script with retry
  const loadPaystackScript = useCallback(() => {
    if (window.PaystackPop) {
      setScriptLoaded(true);
      return () => {};
    }

    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => {
      setScriptLoaded(true);
      setError(null);
    };
    script.onerror = () => {
      setError("Failed to load payment system. Please try again later.");
      logError(new Error("Failed to load Paystack script"), {
        context: "TopUpPayment: Script load error",
      });
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  useEffect(() => {
    const cleanup = loadPaystackScript();
    return cleanup;
  }, [loadPaystackScript]);

  // Verify payment
  const verifyPayment = useCallback(async (reference: string, userId: string) => {
  try {
    // Get user's wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('id, currency')
      .eq('user_id', userId)
      .single();

    if (walletError || !wallet) {
      setError('Wallet not found. Please contact support.');
      logError(walletError || new Error('Wallet not found'), {
        context: 'TopUpPayment: Wallet fetch error',
      });
      setLoading(false);
      return;
    }

    // Record pending transaction
    const { error: transactionError } = await supabase
      .from('wallet_transactions')
      .insert({
        wallet_id: wallet.id,
        user_id: userId,
        amount: parseFloat(amount),
        transaction_type: 'credit',
        payment_reference: reference,
        status: 'pending',
        description: 'Pending wallet top-up via Paystack',
        created_at: new Date().toISOString(),
      });

    if (transactionError) {
      setError('Failed to record transaction. Please contact support.');
      logError(transactionError, {
        context: 'TopUpPayment: Transaction insert error',
      });
      setLoading(false);
      return;
    }

    // Verify payment with Paystack
    const response = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, userId }),
    });
    const result = await response.json();

    if (result.status === 'success') {
      setToast({ message: 'Balance topped up successfully!', type: 'success' });
    } else if (result.status === 'pending' || result.status === 'already_processed') {
      setToast({
        message:
          'Payment initiated successfully! For bank transfers, confirmation may take a few minutes to 24 hours. Check your balance later.',
        type: 'success',
      });
    } else {
      setError(`Payment verification failed: ${result.error || 'Unknown error'}`);
      logError(new Error(result.error || 'Unknown error'), {
        context: 'TopUpPayment: Verification error',
      });
    }
  } catch (error) {
    setError('Error verifying payment. Please contact support.');
    logError(error, { context: 'TopUpPayment: Verification error' });
  } finally {
    setLoading(false);
  }
}, [amount]);

  const handlePayment = useCallback(() => {
    rateLimitThis(1, 3000, `handle paystack topup for user ${user?.id}`);

    const supportedCountries = ["Nigeria", "Ghana", "South Africa"];
const isSupported = supportedCountries.includes(user?.country || "");

if (!isSupported) {
  setError("Sorry, Paystack currently supports payments only from Nigeria, Ghana, and South Africa.");
  setToast({message:'Sorry, Paystack currently supports payments only from Nigeria, Ghana, and South Africa.', type: 'info'})
  return;
}

   if (!user || !user.id) {
    setError("Please log in to top up your balance. User ID is missing.");
    console.error('User or user.id is missing:', { user });
    return;
  }

  console.log('Initiating payment with user ID:', user.id); // Debug log

    if (!scriptLoaded || !window.PaystackPop) {
      setError("Payment system is unavailable. Please try again later.");
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount < minAmount) {
      setError(`Please enter an amount of at least ${currency} ${minAmount}.`);
      return;
    }

    setLoading(true);
    setError(null);

    const paymentAmount = Math.round(parsedAmount * 100); // Convert to kobo/cents
    const payment = window.PaystackPop.setup({
      key: process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY!,
      email: user.email,
      amount: paymentAmount,
      currency,
      metadata: { user_id: user.id },
      channels: isNigeria ? ["card", "bank", "bank_transfer"] : ["card"],
      callback: (response: { reference: string; status: string }) => {
        if (response.status === "success") {
          verifyPayment(response.reference, user.id); // Verify for card payments
        } else {
          setToast({
            message:
              "Payment initiated. For bank transfers, confirmation may take a few minutes to 24 hours. Check your balance later.",
            type: "success",
          });
          setLoading(false);
        }
      },
      onClose: () => {
        setError("Payment cancelled.");
        setLoading(false);
      },
    });

    try {
      payment.openIframe();
    } catch (error) {
      setError("Failed to initiate payment. Please try again.");
      logError(error, { context: "TopUpPayment: Error opening Paystack iframe" });
      setLoading(false);
    }
  }, [user, amount, scriptLoaded, currency, minAmount, verifyPayment, isNigeria]);

  return (
    <div className="p-4 bg-[var(--secondary)] rounded-xl max-w-md mx-auto shadow-md">
      <ToastNote toast={toast} setToast={setToast} />
      <h2 className="text-lg font-semibold text-[var(--primary)] mb-4">
        Top Up Your Balance
      </h2>
      <div className="mb-4">
        <label
          htmlFor="topup-amount"
          className="text-sm text-[var(--black)] mb-1 block"
        >
          Amount ({currency})
        </label>
        <input
          type="number"
          id="topup-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder={`Minimum ${currency} ${minAmount}`}
          className="w-full rounded-lg px-4 py-2 text-sm bg-[transparent] border border-[var(--light)] focus:outline-none focus:border-[var(--primary)]"
          min={minAmount}
          step="0.01"
          disabled={loading}
        />
      </div>
      {error && <p className="text-xs text-red-500 mb-2">{error}</p>}
      <button
        onClick={handlePayment}
        disabled={loading || !user || !scriptLoaded}
        className="w-full bg-[var(--primary)] text-[var(--white)] px-4 py-2 rounded-lg hover:bg-[var(--accent)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "Processing..." : "Pay Now"}
      </button>
      {isNigeria && (
        <p className="text-xs text-[var(--dark)] mt-2">
          Pay via card, bank, or bank transfer (details shown in popup).
        </p>
      )}
    </div>
  );
};

export default TopUpPayment;