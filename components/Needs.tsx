import { useInView } from "react-intersection-observer";
import { Need } from "@/types";
import Link from "next/link";
import { BsClock } from "react-icons/bs";
import moment from "moment";
import { useUser } from "@/context/UserContext";
import { convertPrice } from "@/utils/currencyConverter";
import { useEffect, useState } from "react";
import { FeedbackMessage } from "@/components/FeedbackMessage";

const NeedSkeleton = () => (
  <div className="bg-[var(--secondary)] text-[var(--black)] shadow-md rounded-xl w-full p-4 animate-pulse">
    <div className="h-4 bg-[var(--light)] rounded w-3/4 mb-2" />
    <div className="h-3 bg-[var(--light)] rounded w-full mb-1" />
    <div className="h-3 bg-[var(--light)] rounded w-full mb-1" />
    <div className="h-3 bg-[var(--light)] rounded w-2/3 mb-2" />
    <div className="h-3 bg-[var(--light)] rounded w-1/4 mb-2" />
    <div className="h-3 bg-[var(--light)] rounded w-1/4" />
    <div className="text-[10px] w-full flex items-center justify-end gap-2 pt-5">
      <div className="h-3 bg-[var(--light)] rounded w-1/6" />
      <div className="flex items-center gap-1">
        <div className="h-3 w-3 bg-[var(--light)] rounded" />
        <div className="h-3 bg-[var(--light)] rounded w-1/6" />
      </div>
    </div>
  </div>
);

const NeedCard = ({ need }: { need: Need }) => {
  const { user } = useUser();
  const [displayPrice, setDisplayPrice] = useState<string>("");

  useEffect(() => {
    const updatePrice = async () => {
      const price = await convertPrice(need.price ?? 0, user?.country);
      setDisplayPrice(price);
    };
    updatePrice();
  }, [need.price, user?.country]);

  return (
    <Link
      href={`/need/${need.id}`}
      className="bg-[var(--secondary)] text-[var(--black)] shadow-md rounded-xl w-full p-3 flex flex-col cardmove"
      aria-label={`View need: ${need.title ?? "Untitled"}`}
    >
      <h3 className="text-sm truncate text-[var(--primary)] font-bold">
        {need.title ?? "Untitled"}
      </h3>
      <p className="text-xs line-clamp-3 text-[var(--black)] mb-2">
        {need.description ?? ""}
      </p>
      <p className="text-xs font-bold text-[var(--accent)]">
        {displayPrice}{" "}
        <span className="font-light text-[var(--black)]">
          {need.priceunit ?? ""}
        </span>
      </p>
      <p className="text-xs mt-2 text-[var(--dark)]">
        @{need.location ?? "Unknown"}
      </p>
      <div className="text-[10px] w-full flex items-center justify-end gap-2 pt-5">
        <span className="flex items-center gap-1">
          <BsClock className="text-[var(--secondary)]" />
          {moment(need.updatedat).fromNow()}
        </span>
      </div>
    </Link>
  );
};

interface NeedListProps {
  needs: Need[];
  isLoading: boolean;
  loadMore: () => void;
  hasMore: boolean;
}

const NeedList = ({ needs, isLoading, loadMore, hasMore }: NeedListProps) => {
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
      {isLoading && needs.length === 0 ? (
        Array.from({ length: 4 }).map((_, i) => <NeedSkeleton key={i} />)
      ) : needs.length > 0 ? (
        <>
          {needs.map((need) => (
            <div key={need.id}>
              <NeedCard need={need} />
            </div>
          ))}
          {hasMore && (
            <div ref={loadMoreRef} className="col-span-full text-center py-4">
              {isLoading ? <NeedSkeleton /> : <p>Loading more needs...</p>}
            </div>
          )}
        </>
      ) : (
        <FeedbackMessage
          message={
            isLoading
              ? "Loading needs..."
              : "No needs available for the selected filters."
          }
        />
      )}
    </div>
  );
};

export default NeedList;