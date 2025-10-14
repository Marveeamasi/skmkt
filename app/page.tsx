'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { IoPricetagOutline, IoSearch } from 'react-icons/io5';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { User, Offer, Need, Category, getCurrencySymbol, Toast, NetworkInformation, NavigatorNetwork, Interactions } from '@/types';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { useUser } from '@/context/UserContext';
import { supabase } from '@/lib/supabase';
import Dropdown from '@/components/DropDown';
import { LiaComments } from "react-icons/lia";
import { BiMessageSquareEdit } from 'react-icons/bi';
import { BsClock } from 'react-icons/bs';
import moment from 'moment';
import ActionButton from '@/components/ActionButton';
import { NotificationIcon } from '@/components/NotificationIcon';
import LogoutBtn from '@/components/LogoutBtn';
import ToastNote from '@/components/ToastNote';
import { PiSealCheckFill, PiSealCheckBold } from "react-icons/pi";
import { FeedbackMessage } from '@/components/FeedbackMessage';
import { emailToName, formatNumber, truncateText } from '@/utils/charFormatter';
import { useDebounce } from '@/utils/useDebounce';
import { FaRegUserCircle } from 'react-icons/fa';
import { IoIosPricetag } from 'react-icons/io';
import { TbArrowBadgeLeft, TbArrowBadgeRight } from 'react-icons/tb';
import InfoMenu from '@/components/InfoMenu';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { logError } from '@/utils/logError';
import PatronizeBtn from '@/components/PatronizeBtn';
import { useInView } from 'react-intersection-observer';

// Showcase Skeleton Component
const ShowcaseSkeleton = () => (
  <div className="relative h-48 w-32 rounded-2xl bg-[var(--light)] backdrop-blur-2xl animate-pulse">
    <IoIosPricetag className='absolute top-1 text-[var(--accent)] right-[-10px] rotate-[290deg] text-3xl' />
  </div>
);

// Offer Skeleton Component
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

// Need Skeleton Component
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

const Navbar = ({ activeSection, setActiveSection }: { activeSection: 'offers' | 'needs'; setActiveSection: (section: 'offers' | 'needs') => void }) => (
  <nav className="flex font-light max-w-7xl mx-auto justify-center w-full p-0 sticky top-0 bg-[var(--white)] z-10">
    <div className="flex w-full">
      <button
        onClick={() => setActiveSection('offers')}
        className={`w-full text-sm flex items-center cursor-pointer justify-center pt-5 pb-2 rounded-tr-[500px] ${activeSection === 'offers' && 'bg-[var(--secondary)]'}`}
        aria-label="View offers"
      >
        <IoPricetagOutline className="text-[20px] text-[var(--primary)]" /> Offers
      </button>
      <button
        onClick={() => setActiveSection('needs')}
        className={`w-full text-sm flex items-center cursor-pointer justify-center pt-5 pb-2 rounded-tl-[500px] ${activeSection === 'needs' && 'bg-[var(--secondary)]'}`}
        aria-label="View needs"
      >
        <BiMessageSquareEdit className="text-[20px] text-[var(--primary)]" /> Needs
      </button>
    </div>
  </nav>
);

const ShowcaseCard = ({ item }: { item: User }) => {
  const media = item.banner ?? null;

  return (
    <Link href={`/${item.title ?? 'new'}`} aria-label={`Visit ${item.title ?? 'Untitled'} profile`}>
      <div className="flex flex-col h-48 w-32 bg-[var(--light)] rounded-2xl shadow-lg p-1 relative">
        <IoIosPricetag className='absolute top-1 text-[var(--accent)] right-[-10px] rotate-[290deg] text-3xl' />
        {media?.type === 'video' ? (
          <video src={media.url} autoPlay loop muted className="w-full h-28 rounded-2xl object-cover"/>
        ) : (
          <Image
            width={500}
            height={500}
            priority
            src={media?.url ?? '/dummy.webp'}
            alt={item.title ?? 'Item'}
            className="w-full object-cover rounded-t-2xl h-30"
          />
        )}
        <div className="w-full p-2 rounded-b-2xl" style={{ background: "loyalists" in item || "offers" in item ? 'var(--white)' : 'var(--secondary)', color: "loyalists" in item || "offers" in item ? 'var(--black)' : 'var(--primary)' }}>
          <h3 className="text-xs truncate font-bold text-center">{item.title ?? 'Untitled'}</h3>
          <div className="flex items-center justify-between">
            <p className="text-xs mt-1 flex items-end gap-1 truncate">
              {item.loyalists?.length ?? 0} <span className="text-[10px]">loyalist{(item.loyalists?.length ?? 0) > 1 && 's'}</span>
            </p>
            <p className="text-xs mt-1 flex items-center gap-1 truncate">
              {item.offers?.length ?? 0} <span className="text-[10px]">offer{(item.offers?.length ?? 0) > 1 && 's'}</span>
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
};

const Showcase = ({ isOnline, setToast }: { isOnline: boolean; setToast: (toast: Toast | null) => void }) => {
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
      subscription: { table: "users", event: "UPDATE", filter: "ispremium=eq.true" },
      dedupingInterval: 30000,
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    if (usersError) {
      setToast({ message: "A slight error occurred while getting premium brands and offers", type: "error" });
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
    setCanScrollRight(container.scrollLeft + container.clientWidth < container.scrollWidth);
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
    container.scrollBy({ left: direction === "left" ? -scrollAmount : scrollAmount, behavior: "smooth" });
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
          <div ref={scrollRef} className="flex overflow-x-hidden max-sm:overflow-x-auto space-x-2 scrollbar-hide scroll-smooth">
            {premiumItems.map((item) => (
              <div key={item.id} className="inline-block px-2 max-sm:px-1 flex-shrink-0">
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

const OfferCard = ({ offer, userId, mutate, setToast }: { offer: Offer; userId: string | null; mutate: () => void; setToast: (toast: Toast | null) => void; }) => {
  const router = useRouter();
  const isApproved = userId && offer.approvals?.includes(userId);
  const audioRef = useRef<HTMLAudioElement>(null);

  const handleApproval = useCallback(async () => {
    rateLimitThis(1, 3000, `approving offer from market updates`);
    if (!userId) {
      router.push('/login');
      return;
    }

    try {
      const newApprovals = isApproved
        ? offer.approvals?.filter((id) => id !== userId) ?? []
        : [...(offer.approvals ?? []), userId];
      const { error } = await supabase
        .from('offers')
        .update({ approvals: newApprovals })
        .eq('id', offer.id);
      if (error) throw error;
      mutate();
      if (audioRef.current && !isApproved) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((e) => logError(e, { context: 'Sound play error' }));
      }
      setToast({ message: isApproved ? 'Approval removed!' : 'Offer approved!', type: 'success' });
    } catch (error) {
      setToast({ message: 'This approval failed, you can try again.', type: 'error' });
      logError(error, { context: 'This approval failed, you can try again.', userId });
    }
  }, [offer, userId, isApproved, mutate, router, setToast]);

  return (
    <div className="bg-[var(--secondary)] text-[var(--black)] rounded-xl w-full overflow-hidden cardmove">
      <Link href={`/offer/${offer.id}`} aria-label={`View offer: ${offer.title ?? 'Untitled'}`}>
        {offer.media?.[0]?.type === 'video' ? (
          <video src={offer.media[0].url} controls muted loop className="h-40 w-full object-cover rounded-t-xl"/>
        ) : (
          <Image
            width={500}
            height={500}
            src={offer.media?.[0]?.url ?? '/dummy.webp'}
            alt={offer.title ?? 'Offer'}
            className="h-40 w-full object-cover"
            priority
          />
        )}
        <div className="p-3">
          <h3 className="text-sm truncate font-bold text-[var(--primary)] mb-2">{offer.title ?? 'Untitled'}</h3>
          <div className="flex items-center gap-1 flex-wrap">
            <div>
              {offer.old_price && offer.old_price !== `${getCurrencySymbol(offer.currency ?? 'USD')}${offer.price} ${offer.priceunit}` ? (
                <span className="text-[var(--dark)] line-through decoration-[#888888ee] text-[10px] italic">{offer.old_price}</span>
              ) : null}
              <p className="text-xs font-bold text-[var(--black)]">
                {getCurrencySymbol(offer.currency ?? 'NGN')}
                {formatNumber(offer.price ?? 0)} <span className='font-light'>{offer.priceunit ?? ''}</span>
              </p>
            </div>
            <p className="text-xs text-[var(--black)] rounded-lg bg-[#88888820] px-1">@{offer.location ?? 'Unknown'}</p>
          </div>
        </div>
      </Link>
      {userId !== offer.vendorid && <PatronizeBtn offer={offer} />}
      <div className="flex items-center justify-between gap-2 px-3 pb-3">
        <span onClick={handleApproval} className="flex items-center text-xs gap-1 cursor-pointer" role="button" aria-label={isApproved ? 'Remove approval' : 'Approve offer'}>
          {isApproved ? <PiSealCheckFill className="text-2xl text-[var(--accent)]" /> : <PiSealCheckBold className="text-2xl text-[var(--accent)] animate-pulse" />}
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

const NeedCard = ({ need }: { need: Need }) => (
  <Link href={`/need/${need.id}`} className="bg-[var(--secondary)] text-[var(--black)] shadow-md rounded-xl w-full p-3 flex flex-col cardmove" aria-label={`View need: ${need.title ?? 'Untitled'}`}>
    <h3 className="text-sm truncate text-[var(--primary)] font-bold">{need.title ?? 'Untitled'}</h3>
    <p className="text-xs line-clamp-3 text-[var(--black)] mb-2">{need.description ?? ''}</p>
    <p className="text-xs font-bold text-[var(--accent)]">
      {getCurrencySymbol(need.currency ?? 'USD')}
      {formatNumber(need.price ?? 0)} <span className='font-light text-[var(--black)]'>{need.priceunit ?? ''}</span>
    </p>
    <p className="text-xs mt-2 text-[var(--dark)]">@{need.location ?? 'Unknown'}</p>
    <div className="text-[10px] w-full flex items-center justify-end gap-2 pt-5">
      <span className="flex items-center gap-1">
        <BsClock className="text-[var(--secondary)]" />
        {moment(need.updatedat).fromNow()}
      </span>
    </div>
  </Link>
);

const OfferList = ({
  offers,
  userId,
  isLoading,
  mutate,
  setToast,
  loadMore,
  hasMore,
}: {
  offers: Offer[];
  userId: string | null;
  isLoading: boolean;
  mutate: () => void;
  setToast: (toast: Toast | null) => void;
  loadMore: () => void;
  hasMore: boolean;
}) => {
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
        Array.from({ length: 4 }).map((_, i) => (
          <OfferSkeleton key={i} />
        ))
      ) : offers.length > 0 ? (
        <>
          {offers.map((offer) => (
            <div key={offer.id}>
              <OfferCard setToast={setToast} offer={offer} userId={userId} mutate={mutate} />
            </div>
          ))}
          {hasMore && (
            <div ref={loadMoreRef} className="col-span-full text-center py-4">
              {isLoading ? <OfferSkeleton /> : <p>Loading more offers...</p>}
            </div>
          )}
        </>
      ) : (
        <FeedbackMessage message={isLoading ? "Loading offers..." : "No offers available for the selected filters."} />
      )}
    </div>
  );
};

const NeedList = ({
  needs,
  isLoading,
  loadMore,
  hasMore,
}: {
  needs: Need[];
  isLoading: boolean;
  loadMore: () => void;
  hasMore: boolean;
}) => {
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
        Array.from({ length: 4 }).map((_, i) => (
          <NeedSkeleton key={i} />
        ))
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
        <FeedbackMessage message={isLoading ? "Loading needs..." : "No needs available for the selected filters."} />
      )}
    </div>
  );
};

const getSortKey = (item: Offer | Need, interactions: Interactions): [number, number] => {
  let matchScore = 0;

  if (interactions.recentCategory && item.category === interactions.recentCategory) {
    matchScore += 2;
  }

  if (interactions.recentCurrency && item.currency === interactions.recentCurrency) {
    matchScore += 1;
  }

  if (interactions.recentPrice !== null && item.price !== null && item.price !== undefined) {
    const isNigerian = interactions.recentCurrency === 'NGN';
    if (typeof interactions.recentPrice === "number") {
      const priceDiff = Math.abs(item.price - interactions.recentPrice);
      const priceThreshold = interactions.recentPrice < (isNigerian ? 50000 : 100) ? interactions.recentPrice * 0.2 :
        interactions.recentPrice < (isNigerian ? 500000 : 1000) ? interactions.recentPrice * 0.15 :
          interactions.recentPrice * 0.1;
      if (priceDiff <= priceThreshold) {
        matchScore += 2;
      }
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
    item.location.toLowerCase().includes(interactions.recentLocation.toLowerCase())
  ) {
    matchScore += 3;
  }

  const updated = new Date(item.updatedat ?? '1970-01-01').getTime();
  return [-matchScore, -updated];
};

export default function Home() {
  const { user, getUserInteraction } = useUser();
  const [toast, setToast] = useState<Toast | null>(null);
  const [activeSection, setActiveSection] = useState<'offers' | 'needs'>('offers');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [price, setPrice] = useState<string | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [isOffersLoading, setIsOffersLoading] = useState(true);
  const [isNeedsLoading, setIsNeedsLoading] = useState(true);
  const [showSearchIcon, setShowSearchIcon] = useState(false);
  const searchBarRef = useRef<HTMLInputElement>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const prevNetworkStatus = useRef<'online' | 'offline'>(
    navigator.onLine ? 'online' : 'offline'
  );
  const [offerPage, setOfferPage] = useState(0);
  const [needPage, setNeedPage] = useState(0);
  const [allOffers, setAllOffers] = useState<Offer[]>([]);
  const [allNeeds, setAllNeeds] = useState<Need[]>([]);
  const [hasMoreOffers, setHasMoreOffers] = useState(true);
  const [hasMoreNeeds, setHasMoreNeeds] = useState(true);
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
      searchBarRef.current.scrollIntoView({ behavior: 'smooth' });
      searchBarRef.current.focus();
    }
  }, []);

  const { data: offersData, error: offersError, mutate: mutateOffers } = useSupabaseQuery<Offer[]>(
    `offers_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}_${offerPage}`,
    async () => {
      let query = supabase
        .from('offers')
        .select('id, vendorid, title, description, category, old_price, is_service, price, is_premium, premium_features, premium_payment_ref, priceunit, currency, location, media, approvals, disapprovals, commentlength, createdat, updatedat, tags')
        .order('updatedat', { ascending: false })
        .order('createdat', { ascending: false })
        .range(offerPage * itemsPerPage, (offerPage + 1) * itemsPerPage - 1);

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`);
      }
      if (category) {
        query = query.eq('category', category);
      }
      if (price) {
        query = query.eq('price', Number(price));
      }
      if (location) {
        query = query.ilike('location', `%${location}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      setIsOffersLoading(false);
      return data ?? [];
    },
    {
      subscription: { table: 'offers', event: '*' },
      dedupingInterval: 60000, // Increased for better caching
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return nav.connection || nav.mozConnection || nav.webkitConnection || null;
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      const currentStatus = !online ? 'offline' : 'online';
      if (currentStatus !== prevNetworkStatus.current) {
        if (currentStatus === 'offline') {
          setToast({ message: 'You are offline. Showing cached data.', type: 'info' });
        } else if (currentStatus === 'online') {
          setToast({ message: 'You are back online! Refreshing data.', type: 'info' });
          mutateOffers();
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.addEventListener('offline', updateNetworkStatus);
    const connection = getConnection();
    if (connection) {
      connection.addEventListener('change', updateNetworkStatus);
    }

    return () => {
      window.removeEventListener('online', updateNetworkStatus);
      window.removeEventListener('offline', updateNetworkStatus);
      if (connection) {
        connection.removeEventListener('change', updateNetworkStatus);
      }
    };
  }, [setToast, mutateOffers]);

  const { data: needsData, error: needsError } = useSupabaseQuery<Need[]>(
    `needs_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}_${needPage}`,
    async () => {
      let query = supabase
        .from('needs')
        .select('id, customerid, title, description, category, price, priceunit, currency, location, createdat, updatedat, tags')
        .order('updatedat', { ascending: false })
        .order('createdat', { ascending: false })
        .range(needPage * itemsPerPage, (needPage + 1) * itemsPerPage - 1);

      if (searchQuery) {
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`);
      }
      if (category) {
        query = query.eq('category', category);
      }
      if (price) {
        query = query.eq('price', Number(price));
      }
      if (location) {
        query = query.ilike('location', `%${location}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      setIsNeedsLoading(false);
      return data ?? [];
    },
    {
      subscription: { table: 'needs', event: '*' },
      dedupingInterval: 60000, // Increased for better caching
      enabled: isOnline,
      fallback: [],
    }
  );

  useEffect(() => {
    try {
      if (offersData) {
        setAllOffers((prev) => {
          const newOffers = offerPage === 0 ? offersData : [...prev, ...offersData];
          const uniqueOffers = Array.from(new Map(newOffers.map((item) => [item.id, item])).values());
          setHasMoreOffers(offersData.length === itemsPerPage);
          return uniqueOffers;
        });
      }
    } catch (error) {
      logError(error, { context: 'Error handling offers data' });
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
          const uniqueNeeds = Array.from(new Map(newNeeds.map((item) => [item.id, item])).values());
          setHasMoreNeeds(needsData.length === itemsPerPage);
          return uniqueNeeds;
        });
      }
    } catch (error) {
      logError(error, { context: 'Error handling needs data' });
      setAllNeeds([]);
      setHasMoreNeeds(false);
      setIsNeedsLoading(false);
    }
  }, [needsData, needPage]);

  useEffect(() => {
    if (offersError || needsError) {
      setToast({ message: 'Oops, an error occurred while getting market data', type: 'error' });
      setIsOffersLoading(false);
      setIsNeedsLoading(false);
    }
  }, [offersError, needsError]);

  const { data: locationData, error: locationError } = useSupabaseQuery<string[]>(
    'unique_locations',
    async () => {
      const { data: offerLocations, error: offerError } = await supabase
        .from('offers')
        .select('location')
        .not('location', 'is', null);
      if (offerError) throw offerError;

      const { data: needLocations, error: needError } = await supabase
        .from('needs')
        .select('location')
        .not('location', 'is', null);
      if (needError) throw needError;

      const allLocations = [
        ...(offerLocations?.map((item) => item.location) ?? []),
        ...(needLocations?.map((item) => item.location) ?? []),
      ];
      const uniqueLocations = [...new Set(allLocations)].filter((loc): loc is string => !!loc);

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
      setToast({ message: 'Error fetching locations.', type: 'error' });
      logError(locationError, { context: 'Error fetching locations' });
    }
  }, [locationError]);

  const showAll = useCallback(() => {
    setSearchQuery('');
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
    logError(null, { context: 'User cleared filters', userId: user?.id });
  }, [user?.id]);

  const parseNumberInput = (input: string): number => {
    const cleanInput = input.toLowerCase().replace(/[^0-9.kmb]/g, '');
    const multiplier = cleanInput.includes('b') ? 1_000_000_000 :
      cleanInput.includes('m') ? 1_000_000 :
        cleanInput.includes('k') ? 1_000 : 1;
    const numberPart = parseFloat(cleanInput.replace(/[kmb]/g, ''));
    return isNaN(numberPart) ? 0 : numberPart * multiplier;
  };

  const formatPriceForDisplay = (price: number): string => {
    if (price >= 1_000_000_000) return `${(price / 1_000_000_000).toFixed(1)}B`;
    if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1)}M`;
    if (price >= 1_000) return `${(price / 1_000).toFixed(1)}k`;
    return price.toString();
  };

  const { data: priceData, error: priceError } = useSupabaseQuery<number[]>(
    'unique_prices',
    async () => {
      const { data: offerPrices, error: offerError } = await supabase
        .from('offers')
        .select('price')
        .not('price', 'is', null);
      if (offerError) throw offerError;

      const { data: needPrices, error: needError } = await supabase
        .from('needs')
        .select('price')
        .not('price', 'is', null);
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
      setToast({ message: 'Error fetching prices.', type: 'error' });
      logError(priceError, { context: 'Error fetching prices' });
    }
  }, [priceError]);

  const filteredOffers = useMemo(() => {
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
      result = result.filter((offer) => offer.location?.toLowerCase().includes(location.toLowerCase()));
    }
    return result.sort((a, b) => {
      const [scoreA, updatedA] = getSortKey(a, user?.interactions ?? {});
      const [scoreB, updatedB] = getSortKey(b, user?.interactions ?? {});
      if (scoreA !== scoreB) return scoreA - scoreB;
      return updatedA - updatedB;
    });
  }, [allOffers, user?.interactions, searchQuery, category, price, location]);

  const filteredNeeds = useMemo(() => {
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
      result = result.filter((need) => need.location?.toLowerCase().includes(location.toLowerCase()));
    }
    return result.sort((a, b) => {
      const [scoreA, updatedA] = getSortKey(a, user?.interactions ?? {});
      const [scoreB, updatedB] = getSortKey(b, user?.interactions ?? {});
      if (scoreA !== scoreB) return scoreA - scoreB;
      return updatedA - updatedB;
    });
  }, [allNeeds, user?.interactions, searchQuery, category, price, location]);

  const priceOptions = useMemo(() => (priceData ?? []).slice(0, 40).map(formatPriceForDisplay), [priceData]);

  const setPriceSafe = useCallback(async (value: string | null) => {
    try {
      rateLimitThis(1, 3000, 'in set price safe');
      if (value === null) {
        setPrice(null);
        if (user) {
          await getUserInteraction({ recentPrice: null, recentCurrency: null });
        }
        return;
      }
      const parsedValue = parseNumberInput(value);
      if (isNaN(parsedValue) || parsedValue < 0) {
        setToast({ message: 'Invalid price input.', type: 'error' });
        return;
      }
      const exactPrice = (priceData ?? []).find(price => price === parsedValue);
      if (exactPrice !== undefined) {
        setPrice(exactPrice.toString());
        if (user) {
          await getUserInteraction({ recentPrice: exactPrice, recentCurrency: user?.country === "Nigeria" ? 'NGN' : 'USD' });
        }
      } else {
        setToast({ message: 'No exact price match found.', type: 'error' });
      }
    } catch (error) {
      setToast({ message: 'A slight error occurred.', type: 'error' });
      logError(error, { context: 'Failed to update user interactions.' });
    }
  }, [priceData, setToast, getUserInteraction, user]);

  const locationOptions = useMemo(() => (locationData ?? []).slice(0, 40), [locationData]);

  const setCategorySafe = useCallback(async (value: string | null) => {
    try {
      rateLimitThis(1, 3000, 'in set category safe');
      const trimmedValue = value?.trim() || null;
      setCategory(trimmedValue as Category | null);
      if (trimmedValue && user) {
        await getUserInteraction({ recentCategory: trimmedValue });
      }
    } catch (error) {
      setToast({ message: 'A slight error occurred.', type: 'error' });
      logError(error, { context: 'Failed to update user interactions.' });
    }
  }, [setToast, getUserInteraction, user]);

  const setLocationSafe = useCallback(async (value: string | null) => {
    try {
      rateLimitThis(1, 3000, 'in set location safe');
      const trimmedValue = value?.trim() || null;
      setLocation(trimmedValue);
      if (trimmedValue && user) {
        await getUserInteraction({ recentLocation: trimmedValue });
      }
    } catch (error) {
      setToast({ message: 'A slight error occurred.', type: 'error' });
      logError(error, { context: 'Failed to update user interactions.' });
    }
  }, [user, getUserInteraction]);

  const debouncedSearch = useDebounce(setSearchQuery, 150);

  const loadMoreOffers = useCallback(() => {
    if (hasMoreOffers && !isOffersLoading) {
      setOfferPage((prev) => prev + 1);
      logError(null, { context: 'Loading more offers', page: offerPage + 1, userId: user?.id });
    }
  }, [hasMoreOffers, isOffersLoading, offerPage, user?.id]);

  const loadMoreNeeds = useCallback(() => {
    if (hasMoreNeeds && !isNeedsLoading) {
      setNeedPage((prev) => prev + 1);
      logError(null, { context: 'Loading more needs', page: needPage + 1, userId: user?.id });
    }
  }, [hasMoreNeeds, isNeedsLoading, needPage, user?.id]);

  return (
    <div className="mx-auto w-full max-w-[1600px] bg-[var(--white)] text-[var(--black)] pb-20">
      <ToastNote toast={toast} setToast={setToast} />
      <div className='flex items-center justify-center max-w-7xl mx-auto py-2 max-sm:px-0'>
        <div className='flex items-center justify-between rounded-4xl w-full px-3 py-2 gap-5 bg-[var(--secondary)]'>
          <span className='dirt flex items-center gap-2 text-[var(--black)]'><Image src={'/logo.svg'} width={30} height={30} alt='logo' /> <InfoMenu /> </span>
          <span className='flex items-center gap-2 md:gap-5'>
            <p className='text-sm font-light flex items-center gap-1 text-[var(--dark)]'>{user?.email && <FaRegUserCircle className='text-lg text-[var(--primary)]' />} {truncateText(emailToName(user?.email ?? ''), 8)}</p>
            <LogoutBtn setToast={setToast} redirect='' />
          </span>
        </div>
      </div>
      <Navbar activeSection={activeSection} setActiveSection={setActiveSection} />
      {user && <NotificationIcon userId={user?.id ?? null} />}
      <div className="flex flex-col w-full bg-[var(--secondary)] max-w-7xl mx-auto">
        <div className="p-5">
          <Showcase isOnline={isOnline} setToast={setToast} />
        </div>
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
            <Dropdown label="Category" placeholder="Enter category" isSearchable onSelect={setCategorySafe} />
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
      </div>
      <div className="mt-10 px-5 max-w-7xl mx-auto">
        <h2 className="font-semibold text-center text-sm">
          {`${activeSection === 'offers' ? 'Offer' : 'Need'} Updates`}
        </h2>
        <hr className="w-15 mt-2 mb-10 mx-auto border-2 text-[var(--accent)] rounded-full" />
        {activeSection === 'offers' ? (
          <OfferList
            offers={filteredOffers}
            userId={user?.id ?? null}
            isLoading={isOffersLoading}
            mutate={mutateOffers}
            setToast={setToast}
            loadMore={loadMoreOffers}
            hasMore={hasMoreOffers}
          />
        ) : (
          <NeedList
            needs={filteredNeeds}
            isLoading={isNeedsLoading}
            loadMore={loadMoreNeeds}
            hasMore={hasMoreNeeds}
          />
        )}
      </div>
      <>
        {user && <ActionButton pos='150px' name="shop" label="Brand page" id={user?.title ?? 'new'} Icon={IoPricetagOutline} />}
        <ActionButton pos='20px' name="need" label="I need.." id={''} Icon={BiMessageSquareEdit} />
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