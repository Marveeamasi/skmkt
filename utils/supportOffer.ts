// utils/supportOffer.ts
import { supabase } from "@/lib/supabase";
import { logError } from "@/utils/logError";

export async function supportOffer(
  offerId: string,
  userId: string,
  percentage: number
): Promise<{ success: boolean; message: string; needsTopUp?: boolean }> {
  if (percentage < 4 || percentage > 29) {
    return { success: false, message: "Support percentage must be 4–29%" };
  }

  try {
    const { data: offer, error: offerError } = await supabase
      .from("offers")
      .select("id, title, price, vendorid")
      .eq("id", offerId)
      .single();

    if (offerError || !offer) {
      return { success: false, message: "Offer not found" };
    }

    const amount = (offer.price * percentage) / 100;

    // Get supporter wallet
    const { data: supporterWallet, error: walletError } = await supabase
      .from("wallets")
      .select("id, balance")
      .eq("user_id", userId)
      .single();

    if (walletError || !supporterWallet) {
      return { success: false, message: "Wallet not found" };
    }

    if (supporterWallet.balance < amount) {
      return {
        success: false,
        message: `Insufficient balance. You need ${amount}, but have ${supporterWallet.balance}`,
        needsTopUp: true,
      };
    }

    // Get vendor wallet
    const { data: vendorWallet } = await supabase
      .from("wallets")
      .select("id")
      .eq("user_id", offer.vendorid)
      .single();

    if (!vendorWallet) {
      return { success: false, message: "Vendor wallet not found" };
    }

    // Get user info
    const { data: user } = await supabase
      .from("users")
      .select("title, email")
      .eq("id", userId)
      .single();

    // Begin transaction: deduct + credit + record support
    const { error } = await supabase.rpc("support_offer_transaction", {
      p_supporter_id: userId,
      p_vendor_id: offer.vendorid,
      p_offer_id: offerId,
      p_amount: amount,
      p_percentage: percentage,
      p_offer_title: offer.title,
      p_offer_price: offer.price,
      p_supporter_title: user?.title || null,
      p_supporter_email: user?.email || "",
    });

    if (error) {
      logError(error, { context: "supportOffer transaction" });
      return { success: false, message: "Transaction failed. Try again." };
    }

    return { success: true, message: "Support sent!" };
  } catch (error) {
    logError(error, { context: "supportOffer" });
    return { success: false, message: "Server error" };
  }
}