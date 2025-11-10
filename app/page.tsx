"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { IoPricetagOutline, IoSearch } from "react-icons/io5";
import {
  Offer,
  Need,
  Category,
  Toast,
  NetworkInformation,
  NavigatorNetwork,
  Interactions,
} from "@/types";
import Showcase from "@/components/Showcase";
import OfferList from "@/components/Offers";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { useUser } from "@/context/UserContext";
import { supabase } from "@/lib/supabase";
import Dropdown from "@/components/DropDown";
import { BiMessageSquareEdit } from "react-icons/bi";
import ActionButton from "@/components/ActionButton";
import { NotificationIcon } from "@/components/NotificationIcon";
import LogoutBtn from "@/components/LogoutBtn";
import ToastNote from "@/components/ToastNote";
import { emailToName, truncateText } from "@/utils/charFormatter";
import { useDebounce } from "@/utils/useDebounce";
import { FaRegUserCircle } from "react-icons/fa";
import InfoMenu from "@/components/InfoMenu";
import { rateLimitThis } from "@/utils/rateLimitThis";
import { logError } from "@/utils/logError";
import { getOtherUserInteraction } from "@/utils/getOtherUserInteraction";
import Image from "next/image";
import BalanceDisplay from "@/components/DisplayBalance";
import SupportFeed from "@/components/SupportFeed";
import GroupBuys from "@/components/GroupBuys";
import NeedList from "@/components/Needs";

const Navbar = ({
  activeSection,
  setActiveSection,
}: {
  activeSection: "offers" | "needs" | "support" | "groups";
  setActiveSection: (
    section: "offers" | "needs" | "support" | "groups"
  ) => void;
}) => (
  <nav className="max-w-7xl mx-auto px-5 pt-5 sticky top-0 z-10 bg-[var(--white)]">
    <div className="flex max-sm:justify-between">
      <button
        className={`px-4 pb-2 text-sm font-medium ${
          activeSection === "offers"
            ? "border-b-2 border-[var(--primary)] text-[var(--primary)]"
            : "text-[var(--dark)]"
        }`}
        onClick={() => setActiveSection("offers")}
        aria-label="View offers"
      >
        Offers
      </button>
      <button
        className={`px-4 pb-2 text-sm font-medium ${
          activeSection === "needs"
            ? "border-b-2 border-[var(--primary)] text-[var(--primary)]"
            : "text-[var(--dark)]"
        }`}
        onClick={() => setActiveSection("needs")}
        aria-label="View needs"
      >
        Needs
      </button>
      <button
        className={`px-4 pb-2 text-sm font-medium ${
          activeSection === "support"
            ? "border-b-2 border-[var(--primary)] text-[var(--primary)]"
            : "text-[var(--dark)]"
        }`}
        onClick={() => setActiveSection("support")}
        aria-label="View supports"
      >
        Supports
      </button>
      <button
        className={`px-4 pb-2 text-sm font-medium ${
          activeSection === "groups"
            ? "border-b-2 border-[var(--primary)] text-[var(--primary)]"
            : "text-[var(--dark)]"
        }`}
        onClick={() => setActiveSection("groups")}
        aria-label="View groups"
      >
        Groups
      </button>
    </div>
  </nav>
);

const getSortKey = async (
  item: Offer | Need,
  userId: string | null
): Promise<[number, number]> => {
  let matchScore = 0;
  let interactions: Interactions = {
    recentCategory: null,
    recentPrice: null,
    recentLocation: null,
    recentTags: [],
  };

  if (userId) {
    interactions = await getOtherUserInteraction(userId);
  }

  if (
    interactions.recentCategory &&
    item.category === interactions.recentCategory
  ) {
    matchScore += 2;
  }

  if (interactions.recentPrice != null && item.price != null) {
    const priceDiff = Math.abs(item.price - interactions.recentPrice);
    const priceThreshold =
      interactions.recentPrice < 50000
        ? interactions.recentPrice * 0.2
        : interactions.recentPrice < 500000
        ? interactions.recentPrice * 0.15
        : interactions.recentPrice * 0.1;

    if (priceDiff <= priceThreshold) {
      matchScore += 2;
    }
  }

  if (
    interactions.recentTags &&
    Array.isArray(interactions.recentTags) &&
    interactions.recentTags.length > 0 &&
    Array.isArray(item.tags) &&
    item.tags.some((tag: string) => interactions.recentTags!.includes(tag))
  ) {
    matchScore += 1;
  }

  if (
    interactions.recentLocation &&
    item.location &&
    item.location
      .toLowerCase()
      .includes(interactions.recentLocation.toLowerCase())
  ) {
    matchScore += 3;
  }

  const updated = new Date(item.updatedat ?? "1970-01-01").getTime();
  return [-matchScore, -updated];
};

export default function Home() {
  const { user, getUserInteraction } = useUser();
  const [toast, setToast] = useState<Toast | null>(null);
  const [activeSection, setActiveSection] = useState<
    "offers" | "needs" | "support" | "groups"
  >("offers");
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [price, setPrice] = useState<string | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [isOffersLoading, setIsOffersLoading] = useState(true);
  const [isNeedsLoading, setIsNeedsLoading] = useState(true);
  const [showSearchIcon, setShowSearchIcon] = useState(false);
  const searchBarRef = useRef<HTMLInputElement>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const prevNetworkStatus = useRef<"online" | "offline">(
    navigator.onLine ? "online" : "offline"
  );
  const [offerPage, setOfferPage] = useState(0);
  const [needPage, setNeedPage] = useState(0);
  const [allOffers, setAllOffers] = useState<Offer[]>([]);
  const [allNeeds, setAllNeeds] = useState<Need[]>([]);
  const [hasMoreOffers, setHasMoreOffers] = useState(true);
  const [hasMoreNeeds, setHasMoreNeeds] = useState(true);
  const [sortedOffers, setSortedOffers] = useState<Offer[]>([]);
  const [sortedNeeds, setSortedNeeds] = useState<Need[]>([]);
  const itemsPerPage = 20;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowSearchIcon(!entry.isIntersecting);
      },
      { threshold: 0 }
    );

    const el = searchBarRef.current;
    if (el) {
      observer.observe(el);
    }

    return () => {
      if (el) {
        observer.unobserve(el);
      }
      observer.disconnect();
    };
  }, []);

  const handleSearchIconClick = useCallback(() => {
    if (searchBarRef.current) {
      searchBarRef.current.scrollIntoView({ behavior: "smooth" });
      searchBarRef.current.focus();
    }
  }, []);

  const {
    data: offersData,
    error: offersError,
    mutate: mutateOffers,
  } = useSupabaseQuery<Offer[]>(
    `offers_${
      user?.id || "anonymous"
    }_${searchQuery}_${category}_${price}_${location}_${offerPage}`,
    async () => {
      let query = supabase
        .from("offers")
        .select(
          "id, vendorid, title, description, category, old_price, is_service, price, is_premium, premium_features, premium_payment_ref, priceunit, location, media, approvals, disapprovals, commentlength, createdat, updatedat, tags"
        )
        .order("updatedat", { ascending: false })
        .order("createdat", { ascending: false })
        .range(offerPage * itemsPerPage, (offerPage + 1) * itemsPerPage - 1);

      if (searchQuery) {
        query = query.or(
          `title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`
        );
      }
      if (category) {
        query = query.eq("category", category);
      }
      if (price) {
        query = query.eq("price", Number(price));
      }
      if (location) {
        query = query.ilike("location", `%${location}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      setIsOffersLoading(false);
      return data ?? [];
    },
    {
      subscription: { table: "offers", event: "*" },
      dedupingInterval: 60000,
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return (
        nav.connection || nav.mozConnection || nav.webkitConnection || null
      );
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      const currentStatus = !online ? "offline" : "online";
      if (currentStatus !== prevNetworkStatus.current) {
        if (currentStatus === "offline") {
          setToast({
            message: "You are offline. Showing cached data.",
            type: "info",
          });
        } else if (currentStatus === "online") {
          setToast({
            message: "You are back online! Refreshing data.",
            type: "info",
          });
          mutateOffers();
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    updateNetworkStatus();
    window.addEventListener("online", updateNetworkStatus);
    window.addEventListener("offline", updateNetworkStatus);
    const connection = getConnection();
    if (connection) {
      connection.addEventListener("change", updateNetworkStatus);
    }

    return () => {
      window.removeEventListener("online", updateNetworkStatus);
      window.removeEventListener("offline", updateNetworkStatus);
      if (connection) {
        connection.removeEventListener("change", updateNetworkStatus);
      }
    };
  }, [setToast, mutateOffers]);

  const { data: needsData, error: needsError } = useSupabaseQuery<Need[]>(
    `needs_${
      user?.id || "anonymous"
    }_${searchQuery}_${category}_${price}_${location}_${needPage}`,
    async () => {
      let query = supabase
        .from("needs")
        .select(
          "id, customerid, title, description, category, price, priceunit, location, createdat, updatedat, tags"
        )
        .order("updatedat", { ascending: false })
        .order("createdat", { ascending: false })
        .range(needPage * itemsPerPage, (needPage + 1) * itemsPerPage - 1);

      if (searchQuery) {
        query = query.or(
          `title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`
        );
      }
      if (category) {
        query = query.eq("category", category);
      }
      if (price) {
        query = query.eq("price", Number(price));
      }
      if (location) {
        query = query.ilike("location", `%${location}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      setIsNeedsLoading(false);
      return data ?? [];
    },
    {
      subscription: { table: "needs", event: "*" },
      dedupingInterval: 60000,
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    try {
      if (offersData) {
        setAllOffers((prev) => {
          const newOffers =
            offerPage === 0 ? offersData : [...prev, ...offersData];
          const uniqueOffers = Array.from(
            new Map(newOffers.map((item) => [item.id, item])).values()
          );
          setHasMoreOffers(offersData.length === itemsPerPage);
          return uniqueOffers;
        });
      }
    } catch (error) {
      logError(error, { context: "Error handling offers data" });
      setAllOffers([]);
      setHasMoreOffers(false);
      setIsOffersLoading(false);
    }
  }, [offersData, offerPage]);

  useEffect(() => {
    try {
      if (needsData) {
        setAllNeeds((prev) => {
          const newNeeds = needPage === 0 ? needsData : [...prev, ...needsData];
          const uniqueNeeds = Array.from(
            new Map(newNeeds.map((item) => [item.id, item])).values()
          );
          setHasMoreNeeds(needsData.length === itemsPerPage);
          return uniqueNeeds;
        });
      }
    } catch (error) {
      logError(error, { context: "Error handling needs data" });
      setAllNeeds([]);
      setHasMoreNeeds(false);
      setIsNeedsLoading(false);
    }
  }, [needsData, needPage]);

  useEffect(() => {
    if (offersError || needsError) {
      setToast({
        message: "Oops, an error occurred while getting market data",
        type: "error",
      });
      setIsOffersLoading(false);
      setIsNeedsLoading(false);
    }
  }, [offersError, needsError]);

  const { data: locationData, error: locationError } = useSupabaseQuery<
    string[]
  >(
    "unique_locations",
    async () => {
      const { data: offerLocations, error: offerError } = await supabase
        .from("offers")
        .select("location")
        .not("location", "is", null);
      if (offerError) throw offerError;

      const { data: needLocations, error: needError } = await supabase
        .from("needs")
        .select("location")
        .not("location", "is", null);
      if (needError) throw needError;

      const allLocations = [
        ...(offerLocations?.map((item) => item.location) ?? []),
        ...(needLocations?.map((item) => item.location) ?? []),
      ];
      const uniqueLocations = [...new Set(allLocations)].filter(
        (loc): loc is string => !!loc
      );

      if (user?.country) {
        const userCountry = user.country.toLowerCase();
        return uniqueLocations.sort((a, b) => {
          const aContainsCountry = a.toLowerCase().includes(userCountry);
          const bContainsCountry = b.toLowerCase().includes(userCountry);
          if (aContainsCountry && !bContainsCountry) return -1;
          if (!aContainsCountry && bContainsCountry) return 1;
          return a.localeCompare(b);
        });
      }
      return uniqueLocations.sort();
    },
    {
      dedupingInterval: 120000, // Increased for stable data
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    if (locationError) {
      setToast({ message: "Error fetching locations.", type: "error" });
      logError(locationError, { context: "Error fetching locations" });
    }
  }, [locationError]);

  const showAll = useCallback(() => {
    setSearchQuery("");
    setCategory(null);
    setPrice(null);
    setLocation(null);
    setOfferPage(0);
    setNeedPage(0);
    setAllOffers([]);
    setAllNeeds([]);
    setHasMoreOffers(true);
    setHasMoreNeeds(true);
    setIsOffersLoading(true);
    setIsNeedsLoading(true);
    logError(null, { context: "User cleared filters", userId: user?.id });
  }, [user?.id]);

  const parseNumberInput = (input: string): number => {
    const cleanInput = input.toLowerCase().replace(/[^0-9.kmb]/g, "");
    const multiplier = cleanInput.includes("b")
      ? 1_000_000_000
      : cleanInput.includes("m")
      ? 1_000_000
      : cleanInput.includes("k")
      ? 1_000
      : 1;
    const numberPart = parseFloat(cleanInput.replace(/[kmb]/g, ""));
    return isNaN(numberPart) ? 0 : numberPart * multiplier;
  };

  const formatPriceForDisplay = (price: number): string => {
    if (price >= 1_000_000_000) return `${(price / 1_000_000_000).toFixed(1)}B`;
    if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1)}M`;
    if (price >= 1_000) return `${(price / 1_000).toFixed(1)}k`;
    return price.toString();
  };

  const { data: priceData, error: priceError } = useSupabaseQuery<number[]>(
    "unique_prices",
    async () => {
      const { data: offerPrices, error: offerError } = await supabase
        .from("offers")
        .select("price")
        .not("price", "is", null);
      if (offerError) throw offerError;

      const { data: needPrices, error: needError } = await supabase
        .from("needs")
        .select("price")
        .not("price", "is", null);
      if (needError) throw needError;

      const allPrices = [
        ...(offerPrices?.map((item) => item.price) ?? []),
        ...(needPrices?.map((item) => item.price) ?? []),
      ];
      const uniquePrices = [...new Set(allPrices)]
        .filter((price): price is number => price !== null)
        .sort((a, b) => a - b);

      return uniquePrices;
    },
    {
      dedupingInterval: 120000, // Increased for stable data
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    if (priceError) {
      setToast({ message: "Error fetching prices.", type: "error" });
      logError(priceError, { context: "Error fetching prices" });
    }
  }, [priceError]);

  useEffect(() => {
    const sortOffers = async () => {
      let result = allOffers;
      if (searchQuery) {
        const lowerQuery = searchQuery.toLowerCase();
        result = result.filter(
          (offer) =>
            offer.title?.toLowerCase().includes(lowerQuery) ||
            offer.description?.toLowerCase().includes(lowerQuery) ||
            offer.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))
        );
      }
      if (category) {
        result = result.filter((offer) => offer.category === category);
      }
      if (price) {
        result = result.filter((offer) => offer.price === Number(price));
      }
      if (location) {
        result = result.filter((offer) =>
          offer.location?.toLowerCase().includes(location.toLowerCase())
        );
      }
      const sorted = await Promise.all(
        result.map(async (offer) => ({
          offer,
          sortKey: await getSortKey(offer, user?.id ?? null),
        }))
      );
      sorted.sort((a, b) => {
        const [scoreA, updatedA] = a.sortKey;
        const [scoreB, updatedB] = b.sortKey;
        if (scoreA !== scoreB) return scoreA - scoreB;
        return updatedA - updatedB;
      });
      setSortedOffers(sorted.map((item) => item.offer));
    };
    sortOffers();
  }, [allOffers, user?.id, searchQuery, category, price, location]);

  useEffect(() => {
    const sortNeeds = async () => {
      let result = allNeeds;
      if (searchQuery) {
        const lowerQuery = searchQuery.toLowerCase();
        result = result.filter(
          (need) =>
            need.title?.toLowerCase().includes(lowerQuery) ||
            need.description?.toLowerCase().includes(lowerQuery) ||
            need.tags?.some((tag) => tag.toLowerCase().includes(lowerQuery))
        );
      }
      if (category) {
        result = result.filter((need) => need.category === category);
      }
      if (price) {
        result = result.filter((need) => need.price === Number(price));
      }
      if (location) {
        result = result.filter((need) =>
          need.location?.toLowerCase().includes(location.toLowerCase())
        );
      }
      const sorted = await Promise.all(
        result.map(async (need) => ({
          need,
          sortKey: await getSortKey(need, user?.id ?? null),
        }))
      );
      sorted.sort((a, b) => {
        const [scoreA, updatedA] = a.sortKey;
        const [scoreB, updatedB] = b.sortKey;
        if (scoreA !== scoreB) return scoreA - scoreB;
        return updatedA - updatedB;
      });
      setSortedNeeds(sorted.map((item) => item.need));
    };
    sortNeeds();
  }, [allNeeds, user?.id, searchQuery, category, price, location]);

  const priceOptions = useMemo(
    () => (priceData ?? []).slice(0, 40).map(formatPriceForDisplay),
    [priceData]
  );

  const setPriceSafe = useCallback(
    async (value: string | null) => {
      try {
        rateLimitThis(1, 3000, "in set price safe");
        if (value === null) {
          setPrice(null);
          if (user) {
            await getUserInteraction({ recentPrice: null });
          }
          return;
        }
        const parsedValue = parseNumberInput(value);
        if (isNaN(parsedValue) || parsedValue < 0) {
          setToast({ message: "Invalid price input.", type: "error" });
          return;
        }
        const exactPrice = (priceData ?? []).find(
          (price) => price === parsedValue
        );
        if (exactPrice !== undefined) {
          setPrice(exactPrice.toString());
          if (user) {
            await getUserInteraction({ recentPrice: exactPrice });
          }
        } else {
          setToast({ message: "No exact price match found.", type: "error" });
        }
      } catch (error) {
        setToast({ message: "A slight error occurred.", type: "error" });
        logError(error, { context: "Failed to update user interactions." });
      }
    },
    [priceData, setToast, getUserInteraction, user]
  );

  const locationOptions = useMemo(
    () => (locationData ?? []).slice(0, 40),
    [locationData]
  );

  const setCategorySafe = useCallback(
    async (value: string | null) => {
      try {
        rateLimitThis(1, 3000, "in set category safe");
        const trimmedValue = value?.trim() || null;
        setCategory(trimmedValue as Category | null);
        if (trimmedValue && user) {
          await getUserInteraction({ recentCategory: trimmedValue });
        }
      } catch (error) {
        setToast({ message: "A slight error occurred.", type: "error" });
        logError(error, { context: "Failed to update user interactions." });
      }
    },
    [setToast, getUserInteraction, user]
  );

  const setLocationSafe = useCallback(
    async (value: string | null) => {
      try {
        rateLimitThis(1, 3000, "in set location safe");
        const trimmedValue = value?.trim() || null;
        setLocation(trimmedValue);
        if (trimmedValue && user) {
          await getUserInteraction({ recentLocation: trimmedValue });
        }
      } catch (error) {
        setToast({ message: "A slight error occurred.", type: "error" });
        logError(error, { context: "Failed to update user interactions." });
      }
    },
    [user, getUserInteraction]
  );

  const debouncedSearch = useDebounce(setSearchQuery, 150);

  const loadMoreOffers = useCallback(() => {
    if (hasMoreOffers && !isOffersLoading) {
      setOfferPage((prev) => prev + 1);
      logError(null, {
        context: "Loading more offers",
        page: offerPage + 1,
        userId: user?.id,
      });
    }
  }, [hasMoreOffers, isOffersLoading, offerPage, user?.id]);

  const loadMoreNeeds = useCallback(() => {
    if (hasMoreNeeds && !isNeedsLoading) {
      setNeedPage((prev) => prev + 1);
      logError(null, {
        context: "Loading more needs",
        page: needPage + 1,
        userId: user?.id,
      });
    }
  }, [hasMoreNeeds, isNeedsLoading, needPage, user?.id]);

  return (
    <div className="mx-auto w-full max-w-[1600px] bg-[var(--white)] text-[var(--black)] pb-20">
      <ToastNote toast={toast} setToast={setToast} />
      <div className="flex items-center justify-center max-w-7xl mx-auto py-2 max-sm:px-0">
        <div className="flex items-center justify-between rounded-4xl w-full px-3 py-2 gap-5 bg-[var(--secondary)]">
          <span className="dirt flex items-center gap-2 text-[var(--black)]">
            <Image src={"/logo.svg"} width={30} height={30} alt="logo" />{" "}
            <InfoMenu />{" "}
          </span>
          <span className="flex items-center gap-2 md:gap-5">
            <p className="text-sm font-light flex items-center gap-1 text-[var(--dark)]">
              {user?.email && (
                <FaRegUserCircle className="text-lg text-[var(--primary)]" />
              )}{" "}
              {truncateText(emailToName(user?.email ?? ""), 8)}
            </p>
            <LogoutBtn setToast={setToast} redirect="" />
          </span>
        </div>
      </div>
      <div className="flex max-sm:justify-center max-w-7xl mx-auto">{user && <BalanceDisplay setToast={setToast} />}</div>
      <Navbar
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />
      {user && <NotificationIcon userId={user?.id ?? null} />}
      <div className="flex flex-col w-full bg-[var(--secondary)] max-w-7xl mx-auto">
       {(activeSection === "offers" || activeSection === "needs") && ( 
        <div className="px-5">
          <Showcase isOnline={isOnline} setToast={setToast} />
        </div>
       )}
        {(activeSection === "offers" || activeSection === "needs") && (
          <div className="flex flex-col items-center p-5">
            <input
              ref={searchBarRef}
              type="text"
              id="search-bar"
              aria-label="Search for offers or needs by keywords"
              placeholder="Search keywords: cheap, peppery, insurance, free, rich, furniture, etc"
              onChange={(e) => debouncedSearch(e.target.value)}
              className="w-[95%] max-w-lg rounded-3xl mx-auto px-4 h-[40px] placeholder:text-[var(--black)] placeholder:font-light text-xs bg-[transparent] focus:outline-none ring-1 ring-[var(--light)] focus:ring-[var(--primary)]"
            />
            <div className="mt-4 flex flex-wrap justify-center gap-5">
              <button
                onClick={showAll}
                className="rounded-3xl bg-[var(--primary)] px-4 py-2 cursor-pointer text-[var(--white)] hover:bg-[var(--accent)] transition-colors"
                aria-label="Clear all filters"
              >
                All
              </button>
              <Dropdown
                label="Category"
                placeholder="Enter category"
                isSearchable
                onSelect={setCategorySafe}
              />
              <Dropdown
                label="Price"
                options={priceOptions}
                onSelect={setPriceSafe}
                isSearchable
                placeholder="Enter price (e.g., 50, 3k, 2.5M)"
              />
              <Dropdown
                label="Location"
                options={locationOptions}
                onSelect={setLocationSafe}
                isSearchable
                placeholder="Enter location"
              />
            </div>
          </div>
        )}
      </div>
      <div className="mt-10 px-5 max-w-7xl mx-auto">
        <h2 className="font-semibold text-center text-sm">
          {activeSection === "offers"
            ? "Offer Updates"
            : activeSection === "needs"
            ? "Need Updates"
            : activeSection === "support"
            ? "Support Updates"
            : "Group buys"}
        </h2>
        <hr className="w-15 mt-2 mb-10 mx-auto border-2 text-[var(--accent)] rounded-full" />
        {activeSection === "offers" ? (
          <OfferList
            offers={sortedOffers}
            userId={user?.id ?? null}
            isLoading={isOffersLoading}
            mutate={mutateOffers}
            setToast={setToast}
            loadMore={loadMoreOffers}
            hasMore={hasMoreOffers}
          />
        ) : activeSection === "needs" ? (
          <NeedList
            needs={sortedNeeds}
            isLoading={isNeedsLoading}
            loadMore={loadMoreNeeds}
            hasMore={hasMoreNeeds}
          />
        ) : activeSection === "support" ? (
          <SupportFeed />
        ) : (
          <GroupBuys setToast={setToast} />
        )}
      </div>
      <>
        {user && (
          <ActionButton
            pos="150px"
            name="shop"
            label="Brand page"
            id={user?.title ?? "new"}
            Icon={IoPricetagOutline}
          />
        )}
        <ActionButton
          pos="20px"
          name="need"
          label="I need.."
          id={""}
          Icon={BiMessageSquareEdit}
        />
        {showSearchIcon && (
          <button
            onClick={handleSearchIconClick}
            className="fixed bottom-20 left-5 p-3 rounded-full bg-[var(--black)] text-[var(--white)] hover:bg-[var(--accent)] transition-colors shadow-lg"
            aria-label="Scroll to search bar"
          >
            <IoSearch className="text-xl" />
          </button>
        )}
      </>
    </div>
  );
}
