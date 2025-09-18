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
        className={`w-full text-sm flex items-center cursor-pointer justify-center pt-5 pb-2 rounded-tr-[500px] ${activeSection === 'offers' && 'bg-[var(--secondary)]'
          }`}
      >
        <IoPricetagOutline className="text-[20px] text-[var(--primary)]" /> Offers
      </button>
      <button
        onClick={() => setActiveSection('needs')}
        className={`w-full text-sm flex items-center cursor-pointer justify-center pt-5 pb-2 rounded-tl-[500px] ${activeSection === 'needs' && 'bg-[var(--secondary)]'
          }`}
      >
        <BiMessageSquareEdit className="text-[20px] text-[var(--primary)]" /> Needs
      </button>
    </div>
  </nav>
);

const ShowcaseCard = ({ item }: { item: User }) => {
  const media = item.banner ?? null;

  return (
    <Link href={`/${item.title ?? 'new'}`}>
      <div className="flex flex-col h-48 w-32 bg-[var(--light)] rounded-2xl shadow-lg p-1 relative">
        <IoIosPricetag className='absolute top-1 text-[var(--accent)] right-[-10px] rotate-[290deg] text-3xl' />
        {media?.type === 'video' ? (
          <video src={media.url} autoPlay loop muted className="w-full h-28 rounded-2xl object-cover" />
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

  // Supabase query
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
      localStorage.setItem("showcase_users_cache", JSON.stringify(data ?? []));
      return data ?? [];
    },
    {
      subscription: { table: "users", event: "UPDATE", filter: "ispremium=eq.true" },
      dedupingInterval: 30000,
      enabled: isOnline,
    }
  );

  // Handle data
  useEffect(() => {
    if (usersError) {
      setToast({
        message: "A slight error occurred while getting premium brands and offers",
        type: "error",
      });
      try {
        const cachedUsers = localStorage.getItem("showcase_users_cache");
        if (cachedUsers) {
          const users = JSON.parse(cachedUsers) as User[];
          setIsLoading(false);
          const items = [...users].sort(() => Math.random() - 0.5).slice(0, 50);
          setPremiumItems(items);
        }
      } catch (e) {
      logError(e, {context: 'showcase'});
        setToast({ message: "Oops, a slight error occurred", type: "error" });
      }
    }
    if (usersData) {
      setIsLoading(false);
      const items = [...usersData].sort(() => Math.random() - 0.5).slice(0, 50);
      setPremiumItems(items);
    }
  }, [usersData, usersError, setToast]);

  // Intersection observer for entry animation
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

  // Scroll button logic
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
    const scrollAmount = container.clientWidth * 0.8; // slide ~80% width
    container.scrollBy({ left: direction === "left" ? -scrollAmount : scrollAmount, behavior: "smooth" });
  };

  return (
    <motion.div
      ref={showcaseRef}
      initial={{ x: 100, opacity: 0 }}
      animate={controls}
      className="relative pt-5 max-sm:py-2 rounded-[20px] mt-5 overflow-hidden group"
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
          {/* Scrollable container */}
          <div ref={scrollRef} className="flex overflow-x-hidden max-sm:overflow-x-auto space-x-2 scrollbar-hide scroll-smooth">
            {premiumItems.map((item) => (
              <div key={item.id} className="inline-block px-2 max-sm:px-1 flex-shrink-0">
                <ShowcaseCard item={item} />
              </div>
            ))}
          </div>

          {/* Left Button */}
          {canScrollLeft && (
            <button
              onClick={() => scrollByAmount("left")}
              className="absolute top-1/2 -translate-y-1/2 rounded-full w-10 h-10 flex items-center justify-center bg-[var(--secondary)] left-2 text-3xl text-[var(--black)] hover:text-[var(--accent)] shadow p-2"
            >
              <TbArrowBadgeLeft />
            </button>
          )}

          {/* Right Button */}
          {canScrollRight && (
            <button
              onClick={() => scrollByAmount("right")}
              className="absolute top-1/2 -translate-y-1/2 rounded-full w-10 h-10 flex items-center justify-center bg-[var(--secondary)] right-2 text-3xl shadow p-2 text-[var(--black)] hover:text-[var(--accent)]"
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
        audioRef.current.play().catch((e) => logError(e, {context:'Sound play error:'}));
      }
      setToast({ message: isApproved ? 'Approval removed!' : 'Offer approved!', type: 'success' });
    } catch (error) {
      setToast({ message: 'This approval failed, you can try again.', type: 'error' });
      logError(error, {context: 'This approval failed, you can try again.', userId});
    }
  }, [offer, userId, isApproved, mutate, router, setToast]);

  return (
    <div className="bg-[var(--secondary)] text-[var(--black)] rounded-xl w-full overflow-hidden cardmove">
      <Link href={`/offer/${offer.id}`}>
        {offer.media?.[0]?.type === 'video' ? (
          <video src={offer.media[0].url} controls muted loop className="h-40 w-full object-cover rounded-t-xl" />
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
                  {offer.old_price && offer.old_price === `${getCurrencySymbol(offer.currency ?? 'USD')}${offer.price} ${offer.priceunit}` ? (
                  <></>
                ) : offer.old_price ? (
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
      <div className="flex items-center justify-between gap-2 px-3 pb-3">
        <span onClick={handleApproval} className="flex items-center text-xs gap-1 cursor-pointer">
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
  <Link href={`/need/${need.id}`} className="bg-[var(--secondary)] text-[var(--black)] shadow-md rounded-xl w-full p-3 flex flex-col cardmove">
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
}: {
  offers: Offer[];
  userId: string | null;
  isLoading: boolean;
  mutate: () => void;
  setToast: (toast: Toast | null) => void;
}) => {

  return (
    <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-4 max-lg:grid-cols-2">
      {isLoading ? (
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
        </>
      ) : (
        <FeedbackMessage message="No offers available." />
      )}
    </div>
  );
};

const NeedList = ({
  needs,
  isLoading,
}: {
  needs: Need[];
  isLoading: boolean;
}) => {

  return (
    <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-4 max-lg:grid-cols-2">
      {isLoading ? (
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
        </>
      ) : (
        <FeedbackMessage message="No needs available." />
      )}
    </div>
  );
};

const getSortKey = (item: Offer | Need, interactions: Interactions): [number, number] => {
  let matchScore = 0;

  // Check category match
  if (interactions.recentCategory && item.category === interactions.recentCategory) {
    matchScore += 2;
  }

  // Check currency match
  if (interactions.recentCurrency && item.currency === interactions.recentCurrency) {
    matchScore += 1;
  }

  // Check price match (within a reasonable range, e.g., ±10%)
  if (interactions.recentPrice !== null && item.price !== null && item.price !== undefined) {
    const isNigerian = interactions.recentCurrency == 'NGN';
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

  // Check tags match (at least one common tag)
  if (
    interactions.recentTags &&
    Array.isArray(interactions.recentTags) &&
    interactions.recentTags.length > 0 &&
    Array.isArray(item.tags) &&
    item.tags.some((tag: string) => interactions.recentTags!.includes(tag))
  ) {
    matchScore += 1;
  }

  // Check location match (case-insensitive partial match)
  if (
    interactions.recentLocation &&
    item.location &&
    item.location.toLowerCase().includes(interactions.recentLocation.toLowerCase())
  ) {
    matchScore += 3;
  }

  // Get timestamp for secondary sorting
  const updated = new Date(item.updatedat ?? '1970-01-01').getTime();

  // Return tuple: higher matchScore comes first, then newer updatedat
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
  const [isPoorNetwork, setIsPoorNetwork] = useState(false);
  const prevNetworkStatus = useRef<'online' | 'poor' | 'offline'>(
    navigator.onLine ? 'online' : 'offline'
  );

  // Handle SearchBar visibility
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowSearchIcon(!entry.isIntersecting);
      },
      { threshold: 0 }
    );

    const el = searchBarRef.current; // snapshot ref value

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

  // Handle online/offline status
  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return nav.connection || nav.mozConnection || nav.webkitConnection || null;
    };

    const isPoor = (connection: NetworkInformation | null): boolean => {
      if (!connection) return false;
      return ['slow-2g', '2g'].includes(connection.effectiveType) || connection.downlink < 1;
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      const connection = getConnection();
      const poor = online && isPoor(connection);

      setIsOnline(online);
      setIsPoorNetwork(poor);

      const currentStatus = !online ? 'offline' : poor ? 'poor' : 'online';

      if (currentStatus !== prevNetworkStatus.current) {
        if (currentStatus === 'offline') {
          setToast({ message: 'You are currently offline, please check your internet connection.', type: 'info' });
        } else if (currentStatus === 'poor') {
          setToast({ message: 'Your network is poor right now.', type: 'info' });
        } else if (currentStatus === 'online') {
          setToast({ message: 'You are back online!', type: 'info' });
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    // Initial check on load
    updateNetworkStatus();

    // Listeners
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
  }, [setToast]);

  const { data: offersData, error: offersError, mutate: mutateOffers } = useSupabaseQuery<Offer[]>(
    `offers_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}`,
    async () => {
      let query = supabase
        .from('offers')
        .select('id, vendorid, title, description, category, old_price, price, is_premium, premium_features, premium_payment_ref, priceunit, currency, location, media, approvals, disapprovals, commentlength, createdat, updatedat, tags')
        .order('updatedat', { ascending: false })
        .order('createdat', { ascending: false })
        .limit(100);

      if (searchQuery) {
        setIsOffersLoading(true);
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`);
      }
      if (category) {
        setIsOffersLoading(true);
        query = query.eq('category', category);
      }
      if (price) {
        setIsOffersLoading(true);
        query = query.eq('price', Number(price));
      }
      if (location) {
        setIsOffersLoading(true);
        query = query.ilike('location', `%${location}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      localStorage.setItem(`offers_cache_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}`, JSON.stringify(data ?? []));
      setIsOffersLoading(false);
      return data ?? [];
    },
    {
      subscription: { table: 'offers', event: '*' },
      dedupingInterval: 30000,
      enabled: isOnline,
    }
  );

  const { data: needsData, error: needsError, mutate: mutateNeeds } = useSupabaseQuery<Need[]>(
    `needs_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}`,
    async () => {
      let query = supabase
        .from('needs')
        .select('id, customerid, title, description, category, price, priceunit, currency, location, createdat, updatedat, tags')
        .order('updatedat', { ascending: false })
        .order('createdat', { ascending: false })
        .limit(100);

      if (searchQuery) {
        setIsNeedsLoading(true);
        query = query.or(`title.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,tags.cs.{${searchQuery}}`);
      }
      if (category) {
        setIsNeedsLoading(true);
        query = query.eq('category', category);
      }
      if (price) {
        setIsNeedsLoading(true);
        query = query.eq('price', Number(price));
      }
      if (location) {
        setIsNeedsLoading(true);
        query = query.ilike('location', `%${location}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      localStorage.setItem(`needs_cache_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}`, JSON.stringify(data ?? []));
      setIsNeedsLoading(false);
      return data ?? [];
    },
    {
      subscription: { table: 'needs', event: '*' },
      dedupingInterval: 30000,
      enabled: isOnline,
    }
  );

  useEffect(() => {
    if (offersError || needsError) {
      setToast({ message: 'Oops, an error occurred while getting market data', type: 'error' });
      try {
        const cachedOffers = localStorage.getItem(`offers_cache_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}`);
        const cachedNeeds = localStorage.getItem(`needs_cache_${user?.id || 'anonymous'}_${searchQuery}_${category}_${price}_${location}`);
        if (cachedOffers) {
          setIsOffersLoading(false);
          mutateOffers(JSON.parse(cachedOffers) as Offer[]);
        }
        if (cachedNeeds) {
          setIsNeedsLoading(false);
          mutateNeeds(JSON.parse(cachedNeeds) as Need[]);
        }
      } catch (e) {
        logError(e, {context: 'useeffext to fetch needs and offers'});
        setToast({ message: "Oops, an error occurred, it's getting fixed.", type: 'error' });
      }
    }
  }, [offersError, needsError, user?.id, searchQuery, category, price, location, mutateOffers, mutateNeeds]);

  // Fetch unique locations from offers and needs
  const { data: locationData, error: locationError } = useSupabaseQuery<string[]>(
    'unique_locations',
    async () => {
      // Fetch unique locations from offers
      const { data: offerLocations, error: offerError } = await supabase
        .from('offers')
        .select('location')
        .not('location', 'is', null);
      if (offerError) throw offerError;

      // Fetch unique locations from needs
      const { data: needLocations, error: needError } = await supabase
        .from('needs')
        .select('location')
        .not('location', 'is', null);
      if (needError) throw needError;

      // Combine and deduplicate locations
      const allLocations = [
        ...(offerLocations?.map((item) => item.location) ?? []),
        ...(needLocations?.map((item) => item.location) ?? []),
      ];
      const uniqueLocations = [...new Set(allLocations)].filter((loc): loc is string => !!loc);

      // Sort locations: prioritize those containing user's country if logged in
      if (user?.country) {
        const userCountry = user.country.toLowerCase();
        return uniqueLocations.sort((a, b) => {
          const aContainsCountry = a.toLowerCase().includes(userCountry);
          const bContainsCountry = b.toLowerCase().includes(userCountry);
          if (aContainsCountry && !bContainsCountry) return -1;
          if (!aContainsCountry && bContainsCountry) return 1;
          return a.localeCompare(b); // Alphabetical sort for non-matching locations
        });
      }
      return uniqueLocations.sort(); // Alphabetical sort if no user country
    },
    {
      dedupingInterval: 60000, // Cache for 1 minute
      enabled: isOnline,
    }
  );

  // Handle location fetch errors and use cached data if available
  useEffect(() => {
    if (locationError) {
      setToast({ message: 'Error fetching locations, using cached data.', type: 'error' });
      try {
        const cachedLocations = localStorage.getItem('unique_locations_cache');
        if (cachedLocations) {
          const locations = JSON.parse(cachedLocations) as string[];
          // Sort locations based on user country if available
          if (user?.country) {
            const userCountry = user.country.toLowerCase();
            locations.sort((a, b) => {
              const aContainsCountry = a.toLowerCase().includes(userCountry);
              const bContainsCountry = b.toLowerCase().includes(userCountry);
              if (aContainsCountry && !bContainsCountry) return -1;
              if (!aContainsCountry && bContainsCountry) return 1;
              return a.localeCompare(b);
            });
          } else {
            locations.sort();
          }
          // Update location options
          localStorage.setItem('unique_locations_cache', JSON.stringify(locations));
        }
      } catch (e) {
        logError(e, {context: 'Error loading locations.'});
        setToast({ message: 'Error getting locations.', type: 'error' });
      }
    } else if (locationData) {
      // Cache the fetched locations
      localStorage.setItem('unique_locations_cache', JSON.stringify(locationData));
    }
  }, [locationError, locationData, user?.country]);

  const showAll = useCallback(() => {
    setSearchQuery('');
    setCategory(null);
    setPrice(null);
    setLocation(null);
  }, []);

  // Function to parse user input for numbers (e.g., 3k, 2.5M, 1B)
  const parseNumberInput = (input: string): number => {
    const cleanInput = input.toLowerCase().replace(/[^0-9.kmb]/g, '');
    const multiplier = cleanInput.includes('b') ? 1_000_000_000 :
      cleanInput.includes('m') ? 1_000_000 :
        cleanInput.includes('k') ? 1_000 : 1;
    const numberPart = parseFloat(cleanInput.replace(/[kmb]/g, ''));
    return isNaN(numberPart) ? 0 : numberPart * multiplier;
  };

  // Function to format price for display (e.g., 2000 -> 2k, 34500 -> 34.5k)
  const formatPriceForDisplay = (price: number): string => {
    if (price >= 1_000_000_000) return `${(price / 1_000_000_000).toFixed(1)}B`;
    if (price >= 1_000_000) return `${(price / 1_000_000).toFixed(1)}M`;
    if (price >= 1_000) return `${(price / 1_000).toFixed(1)}k`;
    return price.toString();
  };

  // Fetch unique prices from offers and needs
  const { data: priceData, error: priceError } = useSupabaseQuery<number[]>(
    'unique_prices',
    async () => {
      // Fetch prices from offers
      const { data: offerPrices, error: offerError } = await supabase
        .from('offers')
        .select('price')
        .not('price', 'is', null);
      if (offerError) throw offerError;

      // Fetch prices from needs
      const { data: needPrices, error: needError } = await supabase
        .from('needs')
        .select('price')
        .not('price', 'is', null);
      if (needError) throw needError;

      // Combine, deduplicate, and sort prices
      const allPrices = [
        ...(offerPrices?.map((item) => item.price) ?? []),
        ...(needPrices?.map((item) => item.price) ?? []),
      ];
      const uniquePrices = [...new Set(allPrices)]
        .filter((price): price is number => price !== null)
        .sort((a, b) => a - b);

      localStorage.setItem('unique_prices_cache', JSON.stringify(uniquePrices));
      return uniquePrices;
    },
    {
      dedupingInterval: 60000, // Cache for 1 minute
      enabled: isOnline,
    }
  );

  // Handle price fetch errors and use cached data if available
  useEffect(() => {
    if (priceError) {
      setToast({ message: 'Error fetching prices, using cached data.', type: 'error' });
      try {
        const cachedPrices = localStorage.getItem('unique_prices_cache');
        if (cachedPrices) {
          const prices = JSON.parse(cachedPrices) as number[];
          localStorage.setItem('unique_prices_cache', JSON.stringify(prices.sort((a, b) => a - b)));
        }
      } catch (e) {
        logError(e, {context: 'Error loading prices.'});
        setToast({ message: 'Error loading prices.', type: 'error' });
      }
    } else if (priceData) {
      localStorage.setItem('unique_prices_cache', JSON.stringify(priceData));
    }
  }, [priceError, priceData]);

  const filteredOffers = useMemo(() => {
    const data = offersData ?? [];
    return data.sort((a, b) => {
      const [scoreA, updatedA] = getSortKey(a, user?.interactions ?? {});
      const [scoreB, updatedB] = getSortKey(b, user?.interactions ?? {});
      if (scoreA !== scoreB) return scoreA - scoreB; // Sort by matchScore (descending, so higher score first)
      return updatedA - updatedB; // Within same score, sort by updatedat (descending)
    });
  }, [offersData, user?.interactions]);

  const filteredNeeds = useMemo(() => {
    const data = needsData ?? [];
    return data.sort((a, b) => {
      const [scoreA, updatedA] = getSortKey(a, user?.interactions ?? {});
      const [scoreB, updatedB] = getSortKey(b, user?.interactions ?? {});
      if (scoreA !== scoreB) return scoreA - scoreB; // Sort by matchScore (descending, so higher score first)
      return updatedA - updatedB; // Within same score, sort by updatedat (descending)
    });
  }, [needsData, user?.interactions]);

  const categoryOptions = Object.values(Category);
  const priceOptions = useMemo(() => (priceData ?? []).slice(0, 40).map(formatPriceForDisplay), [priceData]);

  const setPriceSafe = useCallback(async (value: string | null) => {
    if (value === null) {
      setPrice(null);
      if (user) {
        try {
          await getUserInteraction({ recentPrice: null, recentCurrency: null });
        } catch (error) {
          setToast({ message: 'A slight error occured.', type: 'error' });
          logError(error, {context: 'Failed to update user interactions.'});
        }
      }
      return;
    }
    const parsedValue = parseNumberInput(value);
    // Find the exact price match, if it exists
    const exactPrice = (priceData ?? []).find(price => price === parsedValue);
    if (exactPrice !== undefined) {
      setPrice(exactPrice.toString());
      if (user) {
        try {
          await getUserInteraction({ recentPrice: exactPrice, recentCurrency: user?.country === "Nigeria" ? 'NGN' : 'USD' }); // Assuming NGN as default, adjust as needed
        } catch (error) {
          setToast({ message: 'A slight error occured.', type: 'error' });
          logError(error, {context: 'Failed to update user interactions.'});
        }
      }
    } else {
      setToast({ message: 'No exact price match found.', type: 'error' });
    }
  }, [priceData, setToast, getUserInteraction, user]);

  const locationOptions = useMemo(() => (locationData ?? []).slice(0, 40), [locationData]);

  const setCategorySafe = useCallback(async (value: string | null) => {
    if (value && !Object.values(Category).includes(value as Category)) {
      setToast({ message: 'Invalid category selected.', type: 'error' });
      return;
    }
    setCategory(value as Category | null);
    if (value && user) {
      try {
        await getUserInteraction({ recentCategory: value });
      } catch (error) {
        setToast({ message: 'A slight error occured.', type: 'error' });
        logError(error, {context:'Failed to update user interactions.'});
      }
    }
  }, [setToast, getUserInteraction, user]);

  const setLocationSafe = useCallback(async (value: string | null) => {
    setLocation(value);
    if (value && user) {
      try {
        await getUserInteraction({ recentLocation: value });
      } catch (error) {
        setToast({ message: 'A slight error occured.', type: 'error' });
        logError(error, {context:'Failed to update user interactions.'});
      }
    }
  }, [user, getUserInteraction]);

  useEffect(() => {
    if (isPoorNetwork) {
      logError('your nework is poor right now', {context: 'poor network'});
    }
  }, [isPoorNetwork])

  const debouncedSearch = useDebounce(setSearchQuery, 300);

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
            >
              All
            </button>
            <Dropdown label="Category" options={categoryOptions} onSelect={setCategorySafe} />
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
          />
        ) : (
          <NeedList
            needs={filteredNeeds}
            isLoading={isNeedsLoading}
          />
        )}
      </div>
      <div className="fixed z-10 flex bottom-5 w-full px-5 items-center gap-5 justify-between sm:justify-end">
        {user && <ActionButton name="shop" label="My brand" id={user?.title ?? 'new'} Icon={IoPricetagOutline} />}
        <ActionButton name="need" label="I need.." id={''} Icon={BiMessageSquareEdit} />
        {showSearchIcon && (
          <button
            onClick={handleSearchIconClick}
            className="fixed bottom-20 left-5 p-3 rounded-full bg-[var(--black)] text-[var(--white)] hover:bg-[var(--accent)] transition-colors shadow-lg"
            aria-label="Scroll to search bar"
          >
            <IoSearch className="text-xl" />
          </button>
        )}
      </div>
    </div>
  );
}