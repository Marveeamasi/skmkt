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
    <div className="px-3 flex items-center gap-2 bg-gradient-to-r from-[var(--primary)] py-2 to-[var(--accent)]">
    <input
  type="range"
  min="4"
  max="29"
  value={percentage}
  onChange={(e) => setPercentage(+e.target.value)}
  className="flex-1 max-w-[50px] h-2 range-primary"
  disabled={loading}
  style={{
    '--value': `${((percentage - 4) / (29 - 4)) * 100}%`,
  } as React.CSSProperties}
/>
      <button
        onClick={handleSupport}
        disabled={loading}
        className=" text-[var(--black)] px-3 py-1 rounded-full text-xs font-bold bg-[var(--white)] transition disabled:opacity-50"
      >
        {loading ? "...supporting" : `Support this offer with ${percentage}% now : ₦${offer.price && (percentage*offer.price)/100}`}
      </button>
    </div>
  );
};

export default SupportButton;