import { useState, useEffect, useRef } from "react";
import { motion, useAnimation } from "framer-motion";
import { IoIosPricetag } from "react-icons/io";
import Link from "next/link";
import Image from "next/image";
import { TbArrowBadgeLeft, TbArrowBadgeRight } from "react-icons/tb";
import { User, Toast } from "@/types";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { supabase } from "@/lib/supabase";

const ShowcaseCard = ({ item }: { item: User }) => {
  const media = item.banner ?? null;

  return (
    <Link
      href={`/${item.title ?? "new"}`}
      aria-label={`Visit ${item.title ?? "Untitled"} profile`}
    >
      <div className="flex flex-col h-48 w-32 bg-[var(--light)] rounded-2xl shadow-lg p-1 relative">
        <IoIosPricetag className="absolute top-1 text-[var(--accent)] right-[-10px] rotate-[290deg] text-3xl" />
        {media?.type === "video" ? (
          <video
            src={media.url}
            autoPlay
            loop
            muted
            className="w-full h-28 rounded-2xl object-cover"
          />
        ) : (
          <Image
            width={500}
            height={500}
            priority
            src={media?.url ?? "/dummy.webp"}
            alt={item.title ?? "Item"}
            className="w-full object-cover rounded-t-2xl h-30"
          />
        )}
        <div
          className="w-full p-2 rounded-b-2xl"
          style={{
            background:
              "loyalists" in item || "offers" in item
                ? "var(--white)"
                : "var(--secondary)",
            color:
              "loyalists" in item || "offers" in item
                ? "var(--black)"
                : "var(--primary)",
          }}
        >
          <h3 className="text-xs truncate font-bold text-center">
            {item.title ?? "Untitled"}
          </h3>
          <div className="flex items-center justify-between">
            <p className="text-xs mt-1 flex items-end gap-1 truncate">
              {item.loyalists?.length ?? 0}{" "}
              <span className="text-[10px]">
                loyalist{(item.loyalists?.length ?? 0) > 1 && "s"}
              </span>
            </p>
            <p className="text-xs mt-1 flex items-center gap-1 truncate">
              {item.offers?.length ?? 0}{" "}
              <span className="text-[10px]">
                offer{(item.offers?.length ?? 0) > 1 && "s"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
};

const ShowcaseSkeleton = () => (
  <div className="relative h-48 w-32 rounded-2xl bg-[var(--light)] backdrop-blur-2xl animate-pulse">
    <IoIosPricetag className="absolute top-1 text-[var(--accent)] right-[-10px] rotate-[290deg] text-3xl" />
  </div>
);

interface ShowcaseProps {
  isOnline: boolean;
  setToast: (toast: Toast | null) => void;
}

const Showcase = ({ isOnline, setToast }: ShowcaseProps) => {
  const controls = useAnimation();
  const showcaseRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [premiumItems, setPremiumItems] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const { data: usersData, error: usersError } = useSupabaseQuery<User[]>(
    "showcase_users",
    async () => {
      const { data, error } = await supabase
        .from("users")
        .select(
          "id, email, title, banner, fonts, colors, about, otp, sub, subbed, sub_type, sub_expiry, payment_status, payment_ref, loyalists, visits, offers, ispremium, country, createdat, updatedat, hero, footer, offerhover, offerdisplay"
        )
        .eq("ispremium", true)
        .limit(200);

      if (error) throw error;
      return data ?? [];
    },
    {
      subscription: {
        table: "users",
        event: "UPDATE",
        filter: "ispremium=eq.true",
      },
      dedupingInterval: 30000,
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    if (usersError) {
      setToast({
        message:
          "A slight error occurred while getting premium brands and offers",
        type: "error",
      });
      setIsLoading(false);
      setPremiumItems([]);
    }
    if (usersData) {
      setIsLoading(false);
      const items = [...usersData].sort(() => Math.random() - 0.5).slice(0, 50);
      setPremiumItems(items);
    }
  }, [usersData, usersError, setToast]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          controls.start({
            x: 0,
            opacity: 1,
            transition: { duration: 1, ease: "easeOut" },
          });
        }
      },
      { threshold: 0.2 }
    );

    const currentRef = showcaseRef.current;
    if (currentRef) observer.observe(currentRef);
    return () => {
      if (currentRef) observer.unobserve(currentRef);
      observer.disconnect();
    };
  }, [controls]);

  const updateScrollButtons = () => {
    const container = scrollRef.current;
    if (!container) return;
    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(
      container.scrollLeft + container.clientWidth < container.scrollWidth
    );
  };

  useEffect(() => {
    updateScrollButtons();
    const container = scrollRef.current;
    if (!container) return;
    container.addEventListener("scroll", updateScrollButtons);
    window.addEventListener("resize", updateScrollButtons);
    return () => {
      container.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, [premiumItems]);

  const scrollByAmount = (direction: "left" | "right") => {
    const container = scrollRef.current;
    if (!container) return;
    const scrollAmount = container.clientWidth * 0.8;
    container.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  };

  return (
    <motion.div
      ref={showcaseRef}
      initial={{ x: 100, opacity: 0 }}
      animate={controls}
      className="relative pt-5 max-sm:py-2 rounded-[20px] mt-5 overflow-hidden group"
      role="region"
      aria-label="Premium Brands Showcase"
    >
      {isLoading ? (
        <div className="flex space-x-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="inline-block px-2 max-sm:px-1">
              <ShowcaseSkeleton />
            </div>
          ))}
        </div>
      ) : premiumItems.length > 0 ? (
        <div className="relative w-full">
          <div
            ref={scrollRef}
            className="flex overflow-x-hidden max-sm:overflow-x-auto space-x-2 scrollbar-hide scroll-smooth"
          >
            {premiumItems.map((item) => (
              <div
                key={item.id}
                className="inline-block px-2 max-sm:px-1 flex-shrink-0"
              >
                <ShowcaseCard item={item} />
              </div>
            ))}
          </div>
          {canScrollLeft && (
            <button
              onClick={() => scrollByAmount("left")}
              className="absolute top-1/2 -translate-y-1/2 rounded-full w-10 h-10 flex items-center justify-center bg-[var(--secondary)] left-2 text-3xl text-[var(--black)] hover:text-[var(--accent)] shadow p-2"
              aria-label="Scroll left"
            >
              <TbArrowBadgeLeft />
            </button>
          )}
          {canScrollRight && (
            <button
              onClick={() => scrollByAmount("right")}
              className="absolute top-1/2 -translate-y-1/2 rounded-full w-10 h-10 flex items-center justify-center bg-[var(--secondary)] right-2 text-3xl shadow p-2 text-[var(--black)] hover:text-[var(--accent)]"
              aria-label="Scroll right"
            >
              <TbArrowBadgeRight />
            </button>
          )}
        </div>
      ) : (
        <div className="flex space-x-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="inline-block px-2 max-sm:px-1">
              <ShowcaseSkeleton />
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default Showcase;