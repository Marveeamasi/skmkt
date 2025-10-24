'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Need, Category, Toast, NetworkInformation, NavigatorNetwork } from '@/types';
import { IoReturnUpBack } from 'react-icons/io5';
import { BiMessageSquareEdit } from 'react-icons/bi';
import moment from 'moment';
import Link from 'next/link';
import Dropdown from '@/components/DropDown';
import { useUser } from '@/context/UserContext';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { supabase } from '@/lib/supabase';
import { FaPlus, FaRegUserCircle } from 'react-icons/fa';
import { PiTrashSimpleBold } from 'react-icons/pi';
import ToastNote from '@/components/ToastNote';
import Confirm from '@/components/Confirm';
import LogoutBtn from '@/components/LogoutBtn';
import { CiViewTimeline } from "react-icons/ci";
import Image from 'next/image';
import { emailToName, truncateText } from '@/utils/charFormatter';
import { NotificationIcon } from '@/components/NotificationIcon';
import { getSuggestions } from '@/utils/getSuggestions';
import { useDebounce } from '@/utils/useDebounce';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { logError } from '@/utils/logError';
import { checkAndUpdateCategory } from '@/utils/catCheck';
import { getOnlineUsers } from '@/utils/getOnlineUsers';

export default function CustomerNeedsPage() {
  const router = useRouter();
  const { user, getUserInteraction } = useUser();
  const [newNeed, setNewNeed] = useState<Partial<Need>>({
    customerid: user?.id,
    tags: [],
    is_service: null,
  });
  const [allNeeds, setAllNeeds] = useState<Need[]>([]);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [category, setCategory] = useState<Category | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isConfirm, setIsConfirm] = useState<boolean>(false);
  const [needToDelete, setNeedToDelete] = useState<string | null>(null);
  const [isLoadingDelete, setIsLoadingDelete] = useState<boolean>(false);
  const [isLoadingSubmit, setIsLoadingSubmit] = useState<boolean>(false);
  const [page, setPage] = useState<number>(0);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [previousSuggestion, setPreviousSuggestion] = useState<{ title: string; description: string } | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState('');
  const [showTypePopup, setShowTypePopup] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const prevNetworkStatus = useRef<'online' | 'offline'>(
    navigator.onLine ? 'online' : 'offline'
  );
  const ITEMS_PER_PAGE = 20;

  useEffect(() => {
    if (!isEditing && user) {
      setNewNeed({ customerid: user!.id, tags: [] });
    }
  }, [isEditing, user])

  const {
    data: userNeeds,
    mutate,
    error,
  } = useSupabaseQuery<Need[]>(
    user ? `needs-${user.id}-${page}` : '',
    async () => {
      const { data, error } = await supabase
        .from('needs')
        .select('*')
        .eq('customerid', user?.id)
        .order('createdat', { ascending: false })
        .range(page * ITEMS_PER_PAGE, (page * ITEMS_PER_PAGE) + ITEMS_PER_PAGE - 1);
      if (error) throw error;
      localStorage.setItem(`needs_cache_${user?.id}_${page}`, JSON.stringify(data || []));
      setHasMore((data?.length ?? 0) === ITEMS_PER_PAGE);
      return data || [];
    },
    {
      enabled: !!user && isOnline,
      subscription: {
        table: 'needs',
        event: '*',
        filter: `customerid=eq.${user?.id}`,
      },
      dedupingInterval: 30000,
    }
  );

  useEffect(() => {
    if (!user) {
      setToast({ message: "Login to manage and write your needs", type: "info" })
    }
  }, [user])

  useEffect(() => {
    if (userNeeds) {
      setAllNeeds((prev) => {
        const prevIds = new Set(prev.map((n) => n.id));
        const newOnes = userNeeds.filter((n) => !prevIds.has(n.id));
        return [...prev, ...newOnes];
      });
    }
  }, [userNeeds]);

  useEffect(() => {
    if (isLoadingMore && userNeeds) {
      setIsLoadingMore(false);
    }
  }, [userNeeds, isLoadingMore]);

  // MODIFIED: Update category handling to include is_service
  const handleCategorySelect = (category: string, is_service?: boolean) => {
    setCategory(category as Category);
    setNewNeed((prev) => ({ ...prev, category, is_service: is_service ?? null }));
    setShowTypePopup(false); // ADDED: Hide popup when selecting from dropdown
  };

    // Debounce the suggestion fetching
  const debouncedGetSuggestions = useDebounce(async (value: string) => {
    setCategory(value as Category);
  }, 1000);

  // ADDED: Handle custom category input
  const handleCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    debouncedGetSuggestions(value);
    setNewNeed((prev) => ({ ...prev, category: value, is_service: null }));
    setShowTypePopup(!!value); // Show popup when typing
  };

  // ADDED: Handle service/product selection
  const handleTypeSelect = (is_service: boolean) => {
    setNewNeed((prev) => ({ ...prev, is_service }));
    setShowTypePopup(false);
  };

  useEffect(() => {
    if (error && user) {
      try {
        const cachedNeeds = localStorage.getItem(`needs_cache_${user.id}_${page}`);
        if (cachedNeeds) {
          mutate(JSON.parse(cachedNeeds));
          if (!isOnline) {
            setToast({ message: 'Using cached data due to offline status.', type: 'info' });
          }
        } else {
          setToast({ message: 'Error loading needs and no cached data available.', type: 'error' });
        }
      } catch (e) {
        logError(e, { context: 'Failed to parse cached needs' });
        setToast({ message: 'Error loading cached data.', type: 'error' });
      }
    }
  }, [error, isOnline, user, page, mutate]);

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
          setToast({ message: 'You are currently offline, please check your internet connection.', type: 'info' });
        } else if (currentStatus === 'online') {
          setToast({ message: 'You are back online!', type: 'info' });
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
  }, [setToast]);

  // Create notifications for users who have the current user in their loyalists (MODIFIED: Now also sends emails to loyalists unconditionally, as batch offline check via useUserPresence hook is not feasible in async functions without per-user channels; this approximates "if offline" by always sending for alert importance, similar to chat but without realtime check)
  const createNotificationsForLoyalists = async (itemId: string, itemTitle: string, itemType: 'offer' | 'need', action: 'created' | 'updated') => {
    try {
      // Fetch users who have the current user in their loyalists array, now including email for batch email sending
      const { data: usersWithLoyalists, error: userError } = await supabase
        .from('users')
        .select('id, email')
        .contains('loyalists', [user?.id]);
      if (userError) throw userError;

      const loyalistUserIds = usersWithLoyalists?.map((u) => u.id) || [];
      if (loyalistUserIds.length === 0) return; // No users to notify

      // Create notification for each loyalist user
      const notifications = loyalistUserIds.map((loyalistId: string) => ({
        userid: loyalistId,
        type: 'others',
        itemid: itemId,
        senderid: user?.id,
        message: `${itemType === 'offer' ? 'Offer' : 'Need'} ${action}: ${itemTitle}`,
        isread: false,
        createdat: new Date().toISOString(),
        itemtype: itemType,
      }));

      const { error: notificationError } = await supabase
        .from('notifications')
        .insert(notifications);
      if (notificationError) throw notificationError;

      // ADDED: Send emails to all loyalists (always, as offline check not implemented for batch; see comment above)
     let onlineUsers: Set<string>;
    try {
      onlineUsers = await getOnlineUsers();
    } catch (error) {
      logError(error, { context: 'Error fetching online users in createNotificationsForLoyalists' });
      onlineUsers = new Set(); // Fallback to empty set, assume all offline
    }

    // Send emails only to offline loyalists
    for (const loyalist of usersWithLoyalists) {
      if (onlineUsers.has(loyalist.id)) continue; // Skip online users

      const emailText = `${action.charAt(0).toUpperCase() + action.slice(1)} ${itemType} from ${emailToName(user?.email || 'Someone')}: "${itemTitle}". View it at ${process.env.NEXT_PUBLIC_APP_URL}/need/${itemId}.`;
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h1>${action.charAt(0).toUpperCase() + action.slice(1)} ${itemType} Notification</h1>
          <p>You have a ${action} ${itemType} from <strong>${emailToName(user?.email || 'Someone')}</strong>:</p>
          <p>"<strong>${itemTitle}</strong>"</p>
          <p>
            <a href="${process.env.NEXT_PUBLIC_APP_URL}/need/${itemId}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
              View ${itemType}
            </a>
          </p>
          <p>Best regards,<br>SkwerMkt Team</p>
        </div>
      `;

      try {
        await fetch('/api/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: loyalist.email,
            subject: `${action.charAt(0).toUpperCase() + action.slice(1)} ${itemType}: ${itemTitle}`,
            text: emailText,
            html: emailHtml,
          }),
        });
      } catch (emailError) {
        logError(emailError, { context: 'Failed to send email to loyalist' });
      }
    }
  } catch (error) {
    logError(error, { context: 'Error creating notifications for loyalists' });
    setToast({ message: 'Error creating notifications for loyalists.', type: 'error' });
  }
};

  // ADDED: New function to create notifications (and emails) for premium offer owners with "alert on relevant needs" feature
  const createNotificationsForPremiumOffers = async (need: Need, action: 'created' | 'updated') => {
    try {
      // Query user_insights for vendors with matching recentCategory
      const { data: matchedVendorsByCategory, error: categoryError } = await supabase
        .from("user_insights")
        .select("user_id")
        .eq("recent_category", need.category)
        .neq("user_id", need.customerid);
      if (categoryError) {
        console.error("Error fetching vendors by category:", categoryError);
      }

      // Query user_insights for vendors with matching recentTags (using array containment)
      const { data: matchedVendorsByTags, error: tagsError } = await supabase
        .from("user_insights")
        .select("user_id")
        .contains("recent_tags", need.tags || [])
        .neq("user_id", need.customerid);
      if (tagsError) {
        console.error("Error fetching vendors by tags:", tagsError);
      }

      // Query user_insights for vendors with matching recentLocation (using ILIKE for partial matches)
      const { data: matchedVendorsByLocation, error: locationError } = await supabase
        .from("user_insights")
        .select("user_id")
        .ilike("recent_location", `%${need.location && need.location.toLowerCase()}%`)
        .neq("user_id", need.customerid);
      if (locationError) {
        console.error("Error fetching vendors by location:", locationError);
      }

      // Combine unique vendor IDs from category, tags, and location
      const matchedVendorIds = [
        ...(matchedVendorsByCategory?.map((u) => u.user_id) || []),
        ...(matchedVendorsByTags?.map((u) => u.user_id) || []),
        ...(matchedVendorsByLocation?.map((u) => u.user_id) || []),
      ];

      const uniqueVendorIds = [...new Set(matchedVendorIds)];

      if (uniqueVendorIds.length === 0) return;

      // Query premium offers for these vendors with 'alert on relevant needs' feature
      const { data: premiumOffers, error: offerError } = await supabase
        .from('offers')
        .select('id, vendorid, title')
        .eq('is_premium', true)
        .contains('premium_features', ['alert on relevant needs'])
        .eq('category', need.category)
        .in('vendorid', uniqueVendorIds);
      if (offerError) throw offerError;

      const vendorIds = [...new Set(premiumOffers?.map((o) => o.vendorid) || [])];
      if (vendorIds.length === 0) return;

      // Fetch vendor emails
      const { data: vendors, error: vendorError } = await supabase
        .from('users')
        .select('id, email')
        .in('id', vendorIds);
      if (vendorError) throw vendorError;

      const vendorMap = new Map(vendors?.map((v) => [v.id, v]) || []);

      // Create notifications for each unique vendor
      const notifications = vendorIds.map((vendorId: string) => ({
        userid: vendorId,
        type: 'relevant need alert',
        itemid: need.id,
        senderid: need.customerid,
        message: `${action} relevant need: ${need.title} (matches your offer)`,
        isread: false,
        createdat: new Date().toISOString(),
        itemtype: 'need',
      }));

      const { error: notificationError } = await supabase
        .from('notifications')
        .insert(notifications);
      if (notificationError) throw notificationError;

      // Send emails to offline vendors
      let onlineUsers: Set<string>;
      try {
        onlineUsers = await getOnlineUsers();
      } catch (error) {
        logError(error, { context: 'Error fetching online users in createNotificationsForPremiumOffers' });
        onlineUsers = new Set();
      }

      for (const offer of premiumOffers) {
        const vendor = vendorMap.get(offer.vendorid);
        if (!vendor || onlineUsers.has(vendor.id)) continue;

        const emailText = `${action.charAt(0).toUpperCase() + action.slice(1)} relevant need "${need.title}" matching your offer "${offer.title}". View it at ${process.env.NEXT_PUBLIC_APP_URL}/need/${need.id}.`;
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h1>Relevant ${action.charAt(0).toUpperCase() + action.slice(1)} Need Alert</h1>
            <p>A new ${action} need <strong>"${need.title}"</strong> matches your premium offer <strong>"${offer.title}"</strong>:</p>
            <p>Category: ${need.category} | Location: ${need.location}</p>
            <p>
              <a href="${process.env.NEXT_PUBLIC_APP_URL}/need/${need.id}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                View Need
              </a>
            </p>
            <p>Best regards,<br>SkwerMkt Team</p>
          </div>
        `;

        try {
          await fetch('/api/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: vendor.email,
              subject: `Relevant ${action.charAt(0).toUpperCase() + action.slice(1)} Need Alert: ${need.title}`,
              text: emailText,
              html: emailHtml,
            }),
          });
        } catch (emailError) {
          logError(emailError, { context: 'Failed to send email to premium vendor' });
        }
      }
    } catch (error) {
      logError(error, { context: 'Error creating notifications for premium offers' });
      setToast({ message: 'Error creating premium notifications.', type: 'error' });
    }
  };


  const handleSubmitNeed = async (): Promise<void> => {
    rateLimitThis(1, 5000, `Submitting new need`);
    if (!user) {
      router.push('/login?i_need');
      return;
    }
    if (
      !newNeed.title ||
      !newNeed.description ||
      !newNeed.category ||
      !newNeed.price ||
      !newNeed.location ||
      newNeed.is_service === null
    ) {
      setToast({ message: `Please fill in all required fields, ${newNeed.is_service && `including whether the category is a service or product.`}`, type: 'error' });
      return;
    }

    const categoryUpdated = await checkAndUpdateCategory(newNeed.category, newNeed?.is_service ?? false);
    if (!categoryUpdated) {
      logError('category not updated', { context: 'handlesubmitneeds' });
    }

    const newNeedObj: Omit<Need, 'id'> = {
      customerid: user!.id,
      title: newNeed.title,
      description: newNeed.description,
      category: newNeed.category,
      price: Number(newNeed.price),
      priceunit: newNeed.priceunit || 'per unit',
      location: newNeed.location,
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
      tags: newNeed.tags || [],
      is_service: newNeed.is_service,
    };

    setIsLoadingSubmit(true);
    const { data: insertedNeed, error } = await supabase
      .from('needs')
      .insert(newNeedObj)
      .select()
      .single();
    if (error) {
      setIsLoadingSubmit(false);
      logError(error, { context: 'Error inserting need' });
      setToast({ message: 'Error occurred while saving need, please try again.', type: 'error' });
      return;
    }
    // Send notifications if online
    if (navigator.onLine) {
      await createNotificationsForLoyalists(
        insertedNeed.id,
        insertedNeed.title,
        'need',
        'created'
      );
      // ADDED: Notify premium offer owners with relevant need alerts
      await createNotificationsForPremiumOffers(insertedNeed, 'created');
    } else {
      setToast({ message: 'You are offline. Notifications will not be sent.', type: 'info' });
    }

    setToast({ message: 'Need created successfully.', type: 'success' });
    try {
      await getUserInteraction({ recentPrice: newNeed.price, recentCategory: newNeed.category, recentLocation: newNeed.location, recentTags: newNeed.tags || [] });
    } catch (error) {
      setToast({ message: 'A slight error occured.', type: 'error' });
      logError(error, { context: 'Failed to update user interactions.' });
    }
    setIsLoadingSubmit(false);
    setNewNeed({ customerid: user!.id, tags: [], is_service: null });
    setIsEditing(false);
    setCategory(null); // ADDED: Reset category
    setShowTypePopup(false); // ADDED: Hide popup
    setAllNeeds([]);
    setPage(0);
    mutate();
  };

  const deleteNeed = async (needId: string | null) => {
    if (!user) {
      router.push('/login?i_need');
      return;
    }
    if (!needId) return;
    if (!isConfirm) {
      setIsConfirm(true);
      setNeedToDelete(needId);
      return;
    }

    setIsLoadingDelete(true);
    const { error: deleteError } = await supabase.from('needs').delete().eq('id', needId);
    if (deleteError) {
      logError(deleteError, { context: 'Error deleting need' });
      setToast({ message: 'Error occurred while deleting need, please try again.', type: 'error' });
      setIsLoadingDelete(false);
      setIsConfirm(false);
      setNeedToDelete(null);
      return;
    }

    setToast({ message: 'Need deleted successfully.', type: 'success' });
    setIsLoadingDelete(false);
    setIsConfirm(false);
    setNeedToDelete(null);
    setAllNeeds([]);
    setPage(0);
    mutate();
  };

  useEffect(() => {
    let isMounted = true;

    const updateNeed = async () => {
      if (typeof window === 'undefined' || !isMounted) return;
      if (category !== null) {
        setNewNeed((prev) => ({ ...prev, category }));
        try {
          const suggestion = await getSuggestions(
            'need',
            category,
            null,
            newNeed?.title,
            newNeed?.description ?? '',
            previousSuggestion
          );
          if (suggestion && isMounted) {
            setNewNeed((prev) => ({
              ...prev,
              title: suggestion.title,
              description: suggestion.description,
            }));
            setPreviousSuggestion(suggestion);
          }
        } catch (error) {
          logError(error, { context: 'Failed to load category suggestions' });
        }
      }
    };

    updateNeed();
    return () => {
      isMounted = false;
    };
  }, [category, newNeed?.title, newNeed?.description, previousSuggestion]);

  useEffect(() => {
    const fetchTags = async () => {
      if (!category) {
        setAvailableTags([]);
        return;
      }

      const suggestionsData = await (await fetch(`/offer_suggestions.json`)).json();
      if (suggestionsData && suggestionsData[category]?.tags) {
        setAvailableTags(Object.keys(suggestionsData[category].tags));
      }
    };

    fetchTags();
  }, [category]);

  const handleTagsChange = useDebounce(
    useCallback(
      async (tagsInput: string) => {
        const tags = tagsInput
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag);

        try {
          const suggestion = await getSuggestions(
            'offer',
            newNeed?.category || null,
            tags,
            newNeed?.title,
            newNeed?.description ?? '',
            previousSuggestion
          );

          setNewNeed((prev) => {
            if (!prev) return prev;
            const updated = { ...prev, tags };

            if (
              suggestion &&
              (!prev.title ||
                prev.title === 'New Offer' ||
                prev.title === previousSuggestion?.title)
            ) {
              updated.title = suggestion.title;
              updated.description = suggestion.description;
            }

            return updated;
          });

          if (suggestion) setPreviousSuggestion(suggestion);
        } catch (error) {
          logError(error, { context: 'Failed to load tag suggestions' });
          setNewNeed((prev) => (prev ? { ...prev, tags } : prev));
        }
      },
      [newNeed?.category, newNeed?.title, newNeed?.description, previousSuggestion, setNewNeed]
    ),
    300
  );


  const NeedSkeleton = () => (
    <div className="bg-[var(--secondary)] rounded-md w-full animate-pulse h-12 p-2 px-3">
      <div className='w-20 h-5 bg-[var(--light)] animate-pulse'></div>
    </div>
  );

  const SeeMoreCard = ({ onClick, isLoading }: { onClick: () => void; isLoading: boolean }) => (
    <div className="h-12 bg-[var(--primary)] text-[var(--white)] w-full p-3 flex items-center">
      {isLoading ? (
        <span>Loading...</span>
      ) : (
        <button
          onClick={onClick}
        >
          See More
        </button>
      )}
    </div>
  );

  const NeedsList = ({
    needs,
    isLoading,
    loadMore,
    hasMore,
    isLoadingMore,
  }: {
    needs: Need[];
    isLoading: boolean;
    loadMore: () => void;
    hasMore: boolean;
    isLoadingMore: boolean;
  }) => {
    const lastItemRef = useRef<HTMLLIElement | null>(null);

    useEffect(() => {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && hasMore && !isLoadingMore) {
            loadMore();
          }
        },
        { threshold: 0.1 }
      );

      const currentRef = lastItemRef.current;
      if (currentRef) observer.observe(currentRef);
      return () => {
        if (currentRef) observer.unobserve(currentRef);
        observer.disconnect();
      };
    }, [hasMore, isLoadingMore, loadMore]);

    return (
      <>
        <ul
          className="list-none p-0 max-h-[700px] overflow-y-auto flex flex-col gap-2"
        >
          {isLoading ? (
            Array.from({ length: 1 }).map((_, i) => (
              <NeedSkeleton key={i} />
            ))
          ) : needs?.length > 0 ? (
            <>
              {needs.map((need) => (
                <li key={need.id}>
                  <div className="bg-[var(--secondary)] rounded-md p-2 px-3 flex justify-between gap-2 items-center">
                    <div>
                      <div className="text-[10px] mb-1">
                        <strong>{need.title}</strong> ({moment(need.createdat).fromNow()})
                      </div>
                      <p className="text-sm text-[var(--dark)]">{truncateText(need.description ?? '', 20)}</p>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Link
                        href={`/need/${need.id}`}
                        className="text-[var(--dark)] cursor-pointer w-fit px-3 h-8 rounded-full items-center flex justify-center gap-2 border border-[var(--dark)]"
                      >
                        <CiViewTimeline className="text-xl text-[var(--primary)]" />
                        View
                      </Link>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          deleteNeed(need.id);
                        }}
                        className="text-[var(--accent)] w-8 h-8 cursor-pointer rounded-full items-center flex justify-center bg-[var(--white)]"
                      >
                        <PiTrashSimpleBold className="text-xl" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
              {hasMore && (
                <li ref={lastItemRef} key="see-more">
                  <SeeMoreCard onClick={loadMore} isLoading={isLoadingMore} />
                </li>
              )}
            </>
          ) : (
            <p className="border border-[var(--light)] text-[var(--dark)] p-5">No needs created yet.</p>
          )}
        </ul>
      </>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[var(--white)]">
      <ToastNote toast={toast} setToast={setToast} />
      <div className='flex items-center justify-center max-w-7xl mx-auto px-5 py-2 max-sm:px-0'>
        <div className='flex items-center justify-between rounded-4xl w-full px-3 py-2 gap-5 bg-[var(--secondary)]'>
          <span className='flex items-center text-[var(--black)] font-semibold'> Skwer<Image width={30} height={30} src={'/logo.svg'} alt='logo' /></span>          <span className='flex items-center gap-2 md:gap-5'>
            <p className='text-sm font-light flex items-center gap-1 text-[var(--dark)]'>{user?.email && <FaRegUserCircle className='text-lg text-[var(--primary)]' />} {truncateText(emailToName(user?.email ?? ''), 8)}</p>
            <LogoutBtn setToast={setToast} redirect={'customer'} />
          </span>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-5 pt-10 pb-5  sticky top-0 z-10 bg-[var(--white)] text-lg flex items-center justify-between flex-wrap gap-2">
        <div onClick={() => router.back()} className="flex items-center gap-2 cursor-pointer">
          <IoReturnUpBack /> <span className="text-xs">Back</span>
        </div>
        <div className="flex items-center gap-2">
          <BiMessageSquareEdit className="text-xl" /> I need..
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 pb-10 flex max-md:flex-col gap-5">
        {/* Create New Need */}
        <section className="rounded-lg border border-[var(--light)] w-full p-6 max-sm:px-5 mb-6 bg-[var(--white)]">
          <h2 className="text-[var(--primary)] font-bold mb-5 mt-10">Create a New Need</h2>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className={`bg-[var(--light)] h-10 w-10 rounded-full flex justify-center text-[var(--primary)] items-center animate-pulse hover:animate-none cursor-pointer`}
          >
            {isEditing ? <PiTrashSimpleBold /> : <FaPlus />}
          </button>

          {isEditing && (
            <div className="mt-5 rounded grid grid-cols-2 max-md:grid-cols-1 md:gap-5 text-sm">
              <input
                type="text"
                value={newNeed.title || ''}
                onChange={(e) => setNewNeed((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Title"
                className="w-full p-2 mb-2 border-b border-[var(--light)] outline-none"
              />
              <textarea
                value={newNeed.description || ''}
                onChange={(e) => setNewNeed((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Description"
                className="w-full p-2 mb-2 border-b py-0 border-[var(--light)] outline-none min-h-[30px]"
              />
              <div className="flex items-center p-2 mb-2 border-b border-[var(--light)] gap-2 relative">
                <Dropdown
                  label="Category"
                  onSelect={handleCategorySelect} // MODIFIED: Use new handler
                  isSearchable
                  placeholder="Search or select category..." // ADDED: Helpful placeholder
                />
                <input
                  type="text"
                  value={newNeed.category || ''}
                  onChange={handleCategoryInputChange} // ADDED: Handle custom input
                  onFocus={() => setShowTypePopup(!!newNeed.category)} // ADDED: Show popup if category exists
                  placeholder="Enter or select a category"
                  className="flex-[1] h-full outline-none"
                  ref={inputRef}
                />
                {/* ADDED: Service/Product selection popup */}
                {showTypePopup && (
                  <div className="absolute z-20 bottom-full bg-[var(--white)] border border-[var(--light)] text-[var(--dark)] rounded-xl shadow-xl p-2">
                    <p className="text-xs mb-2 text-[var(--black)]">This is a?</p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleTypeSelect(true)}
                        className={`text-xs underline ${newNeed.is_service === true ? 'text-[var(--accent)] font-bold' : ''}`}
                      >
                        Service
                      </button>
                      <button
                        onClick={() => handleTypeSelect(false)}
                        className={`text-xs underline ${newNeed.is_service === false ? 'text-[var(--accent)] font-bold' : ''}`}
                      >
                        Product
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <input
                type="number"
                value={newNeed.price || ''}
                onChange={(e) => setNewNeed((prev) => ({ ...prev, price: Number(e.target.value) }))}
                placeholder="Price"
                className="w-full p-2 mb-2 border-b border-[var(--light)] outline-none"
              />
              <input
                type="text"
                value={newNeed.priceunit || ''}
                onChange={(e) => setNewNeed((prev) => ({ ...prev, priceunit: e.target.value }))}
                placeholder="Price Unit (e.g., per unit)"
                className="w-full p-2 mb-2 border-b border-[var(--light)] outline-none"
              />
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setTagsInput(val);
                  handleTagsChange(val);
                }}
                placeholder={
                  availableTags.length > 0
                    ? `Try tags like: ${availableTags.slice(0, 3).join(', ')}...`
                    : 'Enter tags, comma-separated'
                }
                className="w-full p-2 mb-2 border-b border-[var(--light)] outline-none"
              />
              <input
                type="text"
                value={newNeed.location || ''}
                onChange={(e) => setNewNeed((prev) => ({ ...prev, location: e.target.value }))}
                placeholder="Location"
                className="w-full p-2 mb-2 border-b border-[var(--light)] outline-none"
              />
              <button
                onClick={handleSubmitNeed}
                className="bg-[var(--primary)] text-[var(--white)] flex items-center justify-center gap-2 p-3 rounded-xl h-12 cursor-pointer"
              >
                Submit Need
                {isLoadingSubmit && <Image src={'/loader.svg'} alt='loading' width={30} height={30} />}
              </button>
            </div>
          )}
        </section>

        {/* My Needs */}
        <section className='bg-[var(--white)] sm:w-lg h-fit'>
          <h2 className="text-[var(--black)] font-bold mb-3">My Needs</h2>
          {error && (
            <ToastNote
              toast={{ message: 'Error occurred while loading needs.', type: 'error' }}
              setToast={setToast}
            />
          )}
          <NeedsList
            needs={allNeeds}
            isLoading={!!user && !userNeeds && !error}
            loadMore={() => {
              setIsLoadingMore(true);
              setPage((prev) => prev + 1);
            }}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
          />
        </section>
        {user && <NotificationIcon userId={user?.id ?? null} />
        }
      </div>
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this need?"
        onCancel={() => {
          setIsConfirm(false);
          setNeedToDelete(null);
        }}
        loading={isLoadingDelete}
        onContinue={() => deleteNeed(needToDelete)}
      />
    </div>
  );
}