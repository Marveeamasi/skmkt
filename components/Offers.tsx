import { useInView } from "react-intersection-observer";
import { Offer, Toast } from "@/types";
import { useRouter } from "next/navigation";
import { useRef, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { LiaComments } from "react-icons/lia";
import { BsClock } from "react-icons/bs";
import moment from "moment";
import { PiSealCheckFill, PiSealCheckBold } from "react-icons/pi";
import { supabase } from "@/lib/supabase";
import { useUser } from "@/context/UserContext";
import { rateLimitThis } from "@/utils/rateLimitThis";
import { logError } from "@/utils/logError";
import { convertPrice } from "@/utils/currencyConverter";
import { formatNumber } from "@/utils/charFormatter";
import { FeedbackMessage } from "@/components/FeedbackMessage";
import SupportButton from "./SupportButton";

const OfferSkeleton = () => (
  <div className="bg-[var(--secondary)] text-[var(--black)] shadow-md rounded-xl w-full animate-pulse">
    <div className="h-40 w-full bg-[var(--light)] rounded-t-sm" />
    <div className="p-4 space-y-2">
      <div className="h-4 bg-[var(--light)] rounded w-3/4" />
      <div className="flex items-center gap-1">
        <div className="h-3 bg-[var(--light)] rounded w-1/4" />
        <div className="h-3 bg-[var(--light)] rounded w-1/4" />
      </div>
    </div>
    <div className="flex items-center justify-between gap-2 p-4 pt-0">
      <div className="flex items-center bg-[var(--white)] border border-[#88888879] m-2 p-1 rounded-lg">
        <div className="h-6 w-6 bg-[var(--light)] rounded" />
      </div>
      <div className="h-3 bg-[var(--light)] rounded w-1/6" />
    </div>
    <div className="text-[10px] w-full flex items-center justify-end gap-2 p-4 pb-2 pt-0">
      <div className="h-3 bg-[var(--light)] rounded w-1/6" />
      <div className="flex items-center gap-1">
        <div className="h-3 w-3 bg-[var(--light)] rounded" />
        <div className="h-3 bg-[var(--light)] rounded w-1/6" />
      </div>
    </div>
  </div>
);

const OfferCard = ({
  offer,
  userId,
  mutate,
  setToast,
}: {
  offer: Offer;
  userId: string | null;
  mutate: () => void;
  setToast: (toast: Toast | null) => void;
}) => {
  const router = useRouter();
  const isApproved = userId && offer.approvals?.includes(userId);
  const audioRef = useRef<HTMLAudioElement>(null);
  const { user } = useUser();
  const [displayPrice, setDisplayPrice] = useState<string>("");

  useEffect(() => {
    const updatePrices = async () => {
      const price = await convertPrice(offer.price ?? 0, user?.country);
      setDisplayPrice(price);
    };
    updatePrices();
  }, [offer.price, offer.old_price, user?.country]);

  const handleApproval = useCallback(async () => {
    rateLimitThis(1, 3000, `approving offer from market updates`);
    if (!userId) {
      router.push("/login");
      return;
    }

    try {
      const newApprovals = isApproved
        ? offer.approvals?.filter((id) => id !== userId) ?? []
        : [...(offer.approvals ?? []), userId];
      const { error } = await supabase
        .from("offers")
        .update({ approvals: newApprovals })
        .eq("id", offer.id);
      if (error) throw error;
      mutate();
      if (audioRef.current && !isApproved) {
        audioRef.current.currentTime = 0;
        audioRef.current
          .play()
          .catch((e) => logError(e, { context: "Sound play error" }));
      }
      setToast({
        message: isApproved ? "Approval removed!" : "Offer approved!",
        type: "success",
      });
    } catch (error) {
      setToast({
        message: "This approval failed, you can try again.",
        type: "error",
      });
      logError(error, {
        context: "This approval failed, you can try again.",
        userId,
      });
    }
  }, [offer, userId, isApproved, mutate, router, setToast]);

  return (
    <div className="bg-[var(--secondary)] text-[var(--black)] rounded-xl w-full overflow-hidden cardmove">
      <Link
        href={`/offer/${offer.id}`}
        aria-label={`View offer: ${offer.title ?? "Untitled"}`}
      >
        {offer.media?.[0]?.type === "video" ? (
          <video
            src={offer.media[0].url}
            controls
            muted
            loop
            className="h-40 w-full object-cover rounded-t-xl"
          />
        ) : (
          <Image
            width={500}
            height={500}
            src={offer.media?.[0]?.url ?? "/dummy.webp"}
            alt={offer.title ?? "Offer"}
            className="h-40 w-full object-cover"
            priority
          />
        )}
        <div className="p-3">
          <h3 className="text-sm truncate font-bold text-[var(--primary)] mb-2">
            {offer.title ?? "Untitled"}
          </h3>
          <div className="flex items-center gap-1 flex-wrap">
            <div>
              {offer.old_price &&
              offer.old_price !==
                `${formatNumber(offer.price ?? 0)} ${offer.priceunit}` ? (
                <span className="text-[var(--dark)] line-through text-[10px] italic">
                  {offer.old_price}
                </span>
              ) : null}
              <p className="text-xs font-bold text-[var(--black)]">
                {displayPrice}{" "}
                <span className="font-light">{offer.priceunit ?? ""}</span>
              </p>
            </div>
            <p className="text-xs text-[var(--black)] rounded-lg bg-[#88888820] px-1">
              @{offer.location ?? "Unknown"}
            </p>
          </div>
        </div>
      </Link>
      {userId !== offer.vendorid && <SupportButton offer={offer} setToast={setToast}/>}
      <div className="flex items-center justify-between gap-2 px-3 pb-3">
        <span
          onClick={handleApproval}
          className="flex items-center text-xs gap-1 cursor-pointer"
          role="button"
          aria-label={isApproved ? "Remove approval" : "Approve offer"}
        >
          {isApproved ? (
            <PiSealCheckFill className="text-2xl text-[var(--accent)]" />
          ) : (
            <PiSealCheckBold className="text-2xl text-[var(--accent)] animate-pulse" />
          )}
          {offer.approvals?.length ?? 0}
        </span>
        <p className="text-xs flex items-center">
          <LiaComments className="text-[16px] text-[var(--primary)]" />
          {offer.commentlength ?? 0}
        </p>
        <audio ref={audioRef} src="/sounds/approve.mp3" preload="auto" />
        <span className="flex items-center gap-1 text-[10px]">
          <BsClock className="text-[var(--secondary)]" />
          {moment(offer.updatedat).fromNow()}
        </span>
      </div>
    </div>
  );
};

interface OfferListProps {
  offers: Offer[];
  userId: string | null;
  isLoading: boolean;
  mutate: () => void;
  setToast: (toast: Toast | null) => void;
  loadMore: () => void;
  hasMore: boolean;
}

const OfferList = ({
  offers,
  userId,
  isLoading,
  mutate,
  setToast,
  loadMore,
  hasMore,
}: OfferListProps) => {
  const { ref: loadMoreRef } = useInView({
    threshold: 0.1,
    onChange: (inView) => {
      if (inView && !isLoading && hasMore) {
        loadMore();
      }
    },
  });

  return (
    <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-4 max-lg:grid-cols-2">
      {isLoading && offers.length === 0 ? (
        Array.from({ length: 4 }).map((_, i) => <OfferSkeleton key={i} />)
      ) : offers.length > 0 ? (
        <>
          {offers.map((offer) => (
            <div key={offer.id}>
              <OfferCard
                setToast={setToast}
                offer={offer}
                userId={userId}
                mutate={mutate}
              />
            </div>
          ))}
          {hasMore && (
            <div ref={loadMoreRef} className="col-span-full text-center py-4">
              {isLoading ? <OfferSkeleton /> : <p>Loading more offers...</p>}
            </div>
          )}
        </>
      ) : (
        <FeedbackMessage
          message={
            isLoading
              ? "Loading offers..."
              : "No offers available for the selected filters."
          }
        />
      )}
    </div>
  );
};

export default OfferList;