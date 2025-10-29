import { useUser } from "@/context/UserContext";
import { Offer, Toast } from "@/types";
import { rateLimitThis } from "@/utils/rateLimitThis";
import { supportOffer } from "@/utils/supportOffer";
import { useState } from "react";

const SupportButton = ({ offer, setToast }: { offer: Offer, setToast: (toast: Toast | null) => void }) => {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [percentage, setPercentage] = useState(15); // default 15%

  const handleSupport = async () => {
    if (!user?.id) {
      setToast({ message: "Login to support!", type: "info" });
      return;
    }

    setLoading(true);
    rateLimitThis(1, 2000, `support_${offer.id}`);

    const res = await supportOffer(offer.id!, user.id, percentage);

    if (res.needsTopUp) {
      setToast({ message: res.message, type: "info" });

    } else if (res.success) {
      setToast({ message: "Supported! You're a giant!", type: "success" });
    } else {
      setToast({ message: res.message, type: "error" });
    }

    setLoading(false);
  };

  if (user?.id === offer.vendorid) return null;

  return (
    <div className="p-3 pt-0 flex items-center gap-2">
      <input
        type="range"
        min="4"
        max="29"
        value={percentage}
        onChange={(e) => setPercentage(+e.target.value)}
        className="flex-1 h-1"
        disabled={loading}
      />
      <span className="text-xs font-bold w-10 text-right">{percentage}%</span>
      <button
        onClick={handleSupport}
        disabled={loading}
        className="bg-[var(--accent)] text-white px-3 py-1 rounded-full text-xs font-bold hover:bg-[var(--primary)] transition disabled:opacity-50"
      >
        {loading ? "..." : "Support"}
      </button>
    </div>
  );
};

export default SupportButton;