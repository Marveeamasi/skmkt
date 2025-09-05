'use client'
import { useState, useEffect, ReactNode, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { User, Offer, Media, SocialMedia, HeroSection, Footer, getCurrencySymbol, Category, Toast, NetworkInformation, NavigatorNetwork, getBankImage, BankAccountSchema, BankAccount } from '@/types/index';
import { IoMenu } from 'react-icons/io5';
import moment from 'moment';
import Image from 'next/image';
import Link from 'next/link';
import { GrStatusGood } from 'react-icons/gr';
import { FaInstagram, FaFacebook, FaLinkedin, FaTiktok, FaWhatsapp, FaSnapchat, FaYoutube, FaTwitter } from 'react-icons/fa';
import { formattedText } from '@/utils/formattedText';
import CustomizeCard from '@/components/CustomizeCard';
import OffersEditCard from '@/components/OffersEditCard';
import { useSupabaseQuery } from '@/hooks/useSupabaseQuery';
import { supabase } from '@/lib/supabase';
import { removeMediaFromStorage, uploadMedia } from '@/utils/fileUpload';
import { CurrentUser, useUser } from '@/context/UserContext';
import Confirm from '@/components/Confirm';
import { formatNumber } from '@/utils/charFormatter';
import { BsClock } from 'react-icons/bs';
import ToastNote from '@/components/ToastNote';
import { useDebounce } from '@/utils/useDebounce';
import { IoIosRemoveCircleOutline, IoMdSquareOutline } from 'react-icons/io';
import ActionButton from '@/components/ActionButton';
import { NotificationIcon } from '@/components/NotificationIcon';
import { BiMessageSquareEdit } from 'react-icons/bi';
import ReturnableComponent from '@/components/ReturnableComponent';
import z from 'zod';
import { processVideo } from '@/utils/videoUtils';
import { ImPriceTag } from 'react-icons/im';

export default function BrandPage() {
  const { title } = useParams();
  const router = useRouter();
  const { user: currentUser, updateUser, getUserInteraction } = useUser();
  const currentUserId = currentUser?.id;

  useEffect(() => {
    console.log(currentUser ?? 'no current user');
  }, [currentUser, router]);

  const [isConfirm, setIsConfirm] = useState(false);
  const [offerToDelete, setOfferToDelete] = useState<string | null>(null);
  const [vendor, setVendor] = useState<User | null>(null);
  const [vendorOffers, setVendorOffers] = useState<Offer[]>([]);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isVendor, setIsVendor] = useState<boolean>(false);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const debouncedSearch = useDebounce(setSearchKeyword, 300);
  const [bannerUrl, setBannerUrl] = useState<string>('');
  const [isCreatingOffer, setIsCreatingOffer] = useState<boolean>(false);
  const [newOffer, setNewOffer] = useState<Partial<Offer> | null>(null);
  const [mediaPreviews, setMediaPreviews] = useState<{ [key: number]: string }>({});
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const sectionRef = useRef<HTMLDivElement>(null);
  const customizeButtonRef = useRef<HTMLButtonElement>(null);
  const [selectedThemeName, setSelectedThemeName] = useState('Default');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [originalTitle, setOriginalTitle] = useState<string | null>(null);
  const [isLoadingPatronize, setIsLoadingPatronize] = useState<boolean>(false);
  const [isLoadingSave, setIsLoadingSave] = useState<boolean>(false);
  const [isLoadingConfirm, setIsLoadingConfirm] = useState<boolean>(false);
  const [isLoadingOfferSave, setIsLoadingOfferSave] = useState<boolean>(false);
  const [offerPage, setOfferPage] = useState<number>(0);
  const [isLoadingMoreOffers, setIsLoadingMoreOffers] = useState<boolean>(false);
  const [hasMoreOffers, setHasMoreOffers] = useState<boolean>(true);
  const ITEMS_PER_PAGE = 39;
  const [toast, setToast] = useState<Toast | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isPoorNetwork, setIsPoorNetwork] = useState<boolean>(false);
  const prevNetworkStatus = useRef<'online' | 'poor' | 'offline'>(
    navigator.onLine ? 'online' : 'offline'
  );
const [isProcessingVideo, setIsProcessingVideo] = useState<{index: number, value: boolean}>({index: -1, value: false});
  const socialMediaPlatforms = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'WhatsApp', 'Snapchat', 'YouTube', 'Twitter'];
  const fontFamilies = [
    "bungee", "caveat", "comfortaa", "comic", "edu", "inter", "lexend", "londrina",
    "luckiest", "manrope", "manufacturing", "montserrat", "newsreader",
    "opensans", "oswald", "outfit", "oxygen", "pacifico", "permanent", "poppins",
    "quicksand", "roboto", "bubbles", "dirt", "doodle", "share", "source",
    "square", "twinkle", "urbanist", "work", "zilla", "merriweather", "playfair", "lobster"
  ];

  const normalizedTitle = typeof title === 'string' ? decodeURIComponent(title) : (Array.isArray(title) ? decodeURIComponent(title[0]) : '');
  const isNewBrand = normalizedTitle === 'new';

  const vendorQueryKey = `vendor_by_title_${normalizedTitle}`;

  const { data: fetchedVendor, error: vendorQueryError, mutate: mutateVendor } = useSupabaseQuery<User>(
    vendorQueryKey,
    async () => {
      const query = supabase.from('users').select('*').eq('title', normalizedTitle);
      const { data, error } = await query.single();
      if (error) throw error;
      return data;
    },
    {
      enabled: !!normalizedTitle && !isNewBrand && isOnline,
      subscription: { table: 'users', event: 'UPDATE', filter: `title=eq.${normalizedTitle}` },
      dedupingInterval: 30000
    }
  );

  useEffect(() => {
    if (isNewBrand && !currentUserId) {
      router.push(`/login?${encodeURIComponent(normalizedTitle)}`);
    }
  }, [isNewBrand, currentUserId, router, normalizedTitle]);

  useEffect(() => {
    if (fetchedVendor) {
      if (isNewBrand && fetchedVendor.title) {
        router.replace(`/${fetchedVendor.title.replace(/\s/g, '%20')}`);
        setToast({ message: 'Congrats on starting up your own brand page', type: 'success' });
        return;
      }
      const vendorToSet = (isNewBrand && !fetchedVendor.title) ? {
        ...fetchedVendor,
        title: 'New Brand',
        banner: { type: 'image' as const, url: '/dummy.webp' },
        colors: {
          primary: '#4F7942',
          accent: '#ffae00',
          secondary: '#888888',
          topbar_background: '#ffffff',
          topbar_text: '#1a1a1a',
          body_background: '#f9f9f9',
          body_text: '#333333',
          hero_background: '#ffffff',
          hero_text: '#000000',
          brandname_text: "#4F7942",
          button_text: "#ffffff"
        },
        fonts: { title: 'dirt', heading: 'bubbles', body: 'manrope', action: 'manrope' },
        about: '',
        otp: null,
        loyalists: [],
        offers: [],
        ispremium: false,
        hero: {
          layout: 'split',
          title: 'Welcome to Your Brand',
          description: 'Discover our services and book your appointment today!',
          actionText: 'Book Now',
          actionLink: '#offers',
          buttonStyle: '0',
          bannerBlendWidth: 'full',
          bannerStyle: 'sharp',
          bannerFit: 'fill',
        },
        footer: {
          email: fetchedVendor.email,
          phone: '+234-000-000-0000',
          socialMedia: [],
          bankAccounts: [],
        },
      } : fetchedVendor;
      setVendor(vendorToSet);
      setIsVendor(currentUserId ? fetchedVendor.id === currentUserId : false); // Check isVendor safely
      setOriginalTitle(fetchedVendor.title);
    }
    else{
       const vendorToSet = (isNewBrand) ? {
        id: currentUserId || '',
        title: 'New Brand',
        email: currentUser?.email || '',
      createdat: new Date().toISOString(),
        banner: { type: 'image' as const, url: '/dummy.webp' },
        colors: {
          primary: '#4F7942',
          accent: '#ffae00',
          secondary: '#888888',
          topbar_background: '#ffffff',
          topbar_text: '#1a1a1a',
          body_background: '#f9f9f9',
          body_text: '#333333',
          hero_background: '#ffffff',
          hero_text: '#000000',
          brandname_text: "#4F7942",
          button_text: "#ffffff"
        },
        fonts: { title: 'dirt', heading: 'bubbles', body: 'manrope', action: 'manrope' },
        about: '',
        otp: null,
        loyalists: [],
        offers: [],
        ispremium: false,
        hero: {
          layout: 'split',
          title: 'Welcome to Your Brand',
          description: 'Discover our services and book your appointment today!',
          actionText: 'Book Now',
          actionLink: '#offers',
          buttonStyle: '0',
          bannerBlendWidth: 'full',
          bannerStyle: 'sharp',
          bannerFit: 'fill',
        },
        footer: {
          email: currentUser?.email || '',
          phone: '+234-000-000-0000',
          socialMedia: [],
          bankAccounts: [],
        },
        country: currentUser?.country || 'Nigeria',
        updatedat: new Date().toDateString(),
      } : null;
      setVendor(vendorToSet);
      setIsVendor(true)
    }
  }, [fetchedVendor, isNewBrand, router, currentUserId, currentUser?.country, currentUser?.email]);

  const { data: fetchedOffers, mutate: mutateOffers } = useSupabaseQuery<Offer[]>(
    vendor ? `offers_for_${vendor.id}_${offerPage}` : '',
    async () => {
      const { data, error } = await supabase
        .from('offers')
        .select('*')
        .eq('vendorid', vendor!.id)
        .range(offerPage * ITEMS_PER_PAGE, (offerPage + 1) * ITEMS_PER_PAGE - 1);
      if (error) throw error;
      localStorage.setItem(`offers_cache_${vendor!.id}_${offerPage}`, JSON.stringify(data || []));
      setHasMoreOffers((data?.length ?? 0) >= ITEMS_PER_PAGE);
      return data || [];
    },
    {
      enabled: !!vendor?.id && isOnline,
      subscription: {
        table: 'offers',
        event: '*',
        filter: `vendorid=eq.${vendor?.id}`
      },
      dedupingInterval: 30000
    }
  );

  useEffect(() => {
    if (fetchedOffers) {
      setVendorOffers(fetchedOffers);
    }
  }, [fetchedOffers]);

  useEffect(() => {
    if (vendorQueryError) {
      setError(vendorQueryError.message);
      try {
        const cachedOffers = localStorage.getItem(`offers_cache_${vendor?.id}`);
        if (cachedOffers) {
          setVendorOffers(JSON.parse(cachedOffers));
        }
        if (!isOnline) {
          setToast({ message: 'You are offline, check internet connection to get real time update.', type: 'info' });
        }
      } catch (e) {
        console.error('Failed to parse cached data:', e);
        setToast({ message: 'Error occured, please check internet connection.', type: 'error' });
      }
    }
    setIsLoading(false);
  }, [vendorQueryError, isOnline, vendor?.id, currentUserId]);

  // Handle patronize/unpatronize action
  const handlePatronize = async (): Promise<void> => {
    if (!vendor) return;
    if (!currentUserId) {
      router.push(`/login?${encodeURIComponent(normalizedTitle)}`);
      return;
    }
    const isPatron = vendor.loyalists?.includes(currentUserId) ?? false;
    const updatedLoyalists = isPatron
      ? vendor.loyalists?.filter((id: string): boolean => id !== currentUserId) ?? []
      : [...(vendor.loyalists ?? []), currentUserId];
    const prevLoyalists = vendor.loyalists;
    setVendor((prev: User | null) => prev ? { ...prev, loyalists: updatedLoyalists } : null);
    setIsLoadingPatronize(true);
    const { error } = await supabase.from('users').update({ loyalists: updatedLoyalists }).eq('id', vendor.id);
    if (error) {
      setIsLoadingPatronize(false);
      setVendor((prev: User | null) => prev ? { ...prev, loyalists: prevLoyalists } : null);
      setToast({ message: 'Patronization did not work, please try again' + normalizedTitle, type: 'success' })
      console.error(error);
    } else {
      setIsLoadingPatronize(false);
setToast({ 
  message: `You are ${isPatron ? 'no longer' : 'now'} a loyalist of ${normalizedTitle}`, 
  type: 'success' 
});      mutateVendor();
    }
  };

  // Handle customization
  const handleCustomize = (field: string, value: string | Media | SocialMedia[] | HeroSection | Footer): void => {
    if (!vendor) return;
    if (field === 'title') {
      const sanitizedTitle = value;
      if (sanitizedTitle === 'new' || sanitizedTitle === 'New' || sanitizedTitle === 'NEW') {
        setToast({ message: `Title cannot be ${value}.`, type: 'error' });
        return;
      }
      if (value === 'new') {

      }
      setVendor((prev: User | null) => prev ? { ...prev, title: value as string } : null);
    } else if (field === 'about') {
      setVendor((prev: User | null) => prev ? { ...prev, about: value as string } : null);
    } else if (field === 'banner') {
      setVendor((prev: User | null) => prev ? { ...prev, banner: value as Media } : null);
    } else if (field.startsWith('color')) {
      const colorKey = field.split('-')[1] as keyof User['colors'];
      setVendor((prev: User | null) => prev && prev.colors ? { ...prev, colors: { ...prev.colors, [colorKey]: value } } : null);
    } else if (field.startsWith('font')) {
      const fontKey = field.split('-')[1] as keyof User['fonts'];
      setVendor((prev: User | null) => prev && prev.fonts ? { ...prev, fonts: { ...prev.fonts, [fontKey]: value } } : null);
    } else if (field === 'hero') {
      setVendor((prev: User | null) => prev ? { ...prev, hero: value as HeroSection } : null);
    } else if (field === 'footer') {
      setVendor((prev: User | null) => prev ? { ...prev, footer: value as Footer } : null);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        sectionRef.current &&
        !sectionRef.current.contains(target) &&
        customizeButtonRef.current &&
        !customizeButtonRef.current.contains(target)
      ) {
        setIsEditing(false);
      }
    };

    if (isEditing) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isEditing]);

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

  useEffect(() => {
  if (isPoorNetwork) {
    console.log('you are on 2g network');
  }
}, [isPoorNetwork]);


  const handleColorChange = (key: string, value: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(() => {
      handleCustomize(`color-${key}`, value);
    }, 100); // delay 100ms
  };

  // Handle adding social media
  const addSocialMedia = () => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      return {
        ...prev,
        footer: {
          ...prev.footer,
          socialMedia: [...(prev.footer.socialMedia ?? []), { platform: socialMediaPlatforms[0], url: '' }],
        },
      };
    });
  };

  // Handle updating social media
  const updateSocialMedia = (index: number, field: keyof SocialMedia, value: string) => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      const newSocialMedia = [...(prev.footer.socialMedia ?? [])];
      newSocialMedia[index] = { ...newSocialMedia[index], [field]: value };
      return { ...prev, footer: { ...prev.footer, socialMedia: newSocialMedia } };
    });
  };

  // Handle removing social media
  const removeSocialMedia = (index: number) => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      const newSocialMedia = (prev.footer.socialMedia ?? []).filter((_, i) => i !== index);
      return { ...prev, footer: { ...prev.footer, socialMedia: newSocialMedia } };
    });
  };

  // Handle adding bank account
const addBankAccount = () => {
  setVendor((prev: User | null) => {
    if (!prev || !prev.footer) return prev;
    return {
      ...prev,
      footer: {
        ...prev.footer,
        bankAccounts: [...(prev.footer.bankAccounts ?? []), { name: '', number: 0, bank: '' }],
      },
    };
  });
};

// Handle updating bank account
const updateBankAccount = (index: number, field: keyof BankAccount, value: string | number) => {
  setVendor((prev: User | null) => {
    if (!prev || !prev.footer) return prev;
    const newBankAccounts = [...(prev.footer.bankAccounts ?? [])];
    newBankAccounts[index] = { ...newBankAccounts[index], [field]: value };
    return { ...prev, footer: { ...prev.footer, bankAccounts: newBankAccounts } };
  });
};

// Handle removing bank account
const removeBankAccount = (index: number) => {
  setVendor((prev: User | null) => {
    if (!prev || !prev.footer) return prev;
    const newBankAccounts = (prev.footer.bankAccounts ?? []).filter((_, i) => i !== index);
    return { ...prev, footer: { ...prev.footer, bankAccounts: newBankAccounts } };
  });
};

  // Handle creating a new offer
  const handleCreateNewOffer = () => {
    const newOfferId = `offer${Date.now()}`;
    const defaultOffer: Partial<Offer> = {
      id: newOfferId,
      title: 'New Offer',
      description: 'New offer description',
      category: Category.Accessories, // Default to first enum value
      price: 0,
      priceunit: 'per unit',
      currency: 'NGN',
      location: '',
      vendorid: currentUserId,
      media: [
        { type: 'image' as const, url: '/dummy.webp' },
        { type: 'image' as const, url: '/dummy.webp' },
        { type: 'image' as const, url: '/dummy.webp' },
        { type: 'image' as const, url: '/dummy.webp' }
      ],
      tags: [],
      approvals: [],
      commentlength: 0,
      ispremium: false,
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
    };
    setNewOffer(defaultOffer);
    setIsCreatingOffer(true);
  };

  const createNotificationsForLoyalists = async (itemId: string, itemTitle: string, itemType: 'offer' | 'need', action: 'created' | 'updated') => {
  try {
    // Fetch the current user's loyalists from the users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('loyalists')
      .eq('id', vendor?.id)
      .single();
    if (userError) throw userError;

    const loyalists = userData?.loyalists || [];
    if (loyalists.length === 0) return; // No loyalists to notify

    // Create notification for each loyalist
    const notifications = loyalists.map((loyalistId: string) => ({
      userid: loyalistId,
      type: 'others',
      itemid: itemId,
      senderid: vendor?.id,
      message: `${itemType === 'offer' ? 'Offer' : 'Need'} ${action}: ${itemTitle}`,
      isread: false,
      createdat: new Date().toISOString(),
      itemtype: itemType,
    }));

    const { error: notificationError } = await supabase
      .from('notifications')
      .insert(notifications);
    if (notificationError) throw notificationError;

    console.log('Notifications created for loyalists');
  } catch (error) {
    console.error('Error creating notifications for loyalists:', error);
    setToast({ message: 'Error creating notifications for loyalists.', type: 'error' });
  }
};

  // Save new offer
  const saveNewOffer = async () => {
    if (!newOffer || !vendor ) return;

       if (
        !newOffer.title ||
        newOffer.title === 'New Offer' ||
        !newOffer.description ||
        newOffer.description === 'New offer description' ||
        newOffer.price === 0 ||
        !newOffer.location ||
        newOffer.location === '' ||
        newOffer.media?.some(m => !m.url || m.url === '/dummy.webp')
    ) {
        setIsLoadingOfferSave(false);
        setToast({ message: 'Please fill in all required fields (title, description, price, location, and valid media URLs) with non-default values.', type: 'error' });
        return;
    }

    setIsLoadingOfferSave(true);

    const videoCount = newOffer.media?.filter(m => m.type === 'video').length ?? 0;
    if (videoCount > 1) {
      setIsLoadingOfferSave(false);
      setToast({ message: 'Maximum of 1 videos allowed.', type: 'error' });
      return;
    }

    const uploadedMedia = await Promise.all(
      newOffer.media?.map(async (m, i) => {
        if (mediaFiles[i]) {
          const url = await uploadMedia(mediaFiles[i]);
          return { type: m.type as 'image' | 'video', url };
        }
        return { ...m, type: m.type as 'image' | 'video' };
      }) ?? []
    );

    if (uploadedMedia.length < 3 || uploadedMedia.length > 5) {
      setIsLoadingOfferSave(false);
      setToast({ message: 'Offer must have between 3 and 5 media items (images or videos).', type: 'error' });
      return;
    }

    const offerToInsert: Omit<Offer, 'id' | 'createdat' | 'updatedat'> = {
      vendorid: vendor.id,
      title: newOffer.title ?? 'New Offer',
      description: newOffer.description ?? '',
      category: newOffer.category ?? Category.Accessories,
      price: newOffer.price ?? 0,
      priceunit: newOffer.priceunit ?? 'per unit',
      currency: newOffer.currency ?? 'NGN',
      location: newOffer.location ?? '',
      media: uploadedMedia,
      approvals: newOffer.approvals ?? [],
      disapprovals: newOffer.disapprovals ?? [],
      commentlength: newOffer.commentlength ?? 0,
      ispremium: newOffer.ispremium ?? false,
      tags: newOffer.tags ?? [],
    };

    const { data: insertedOffer, error: insertError } = await supabase.from('offers').insert(offerToInsert).select().single();
    if (insertError) {
      console.error(insertError);
      setIsLoadingOfferSave(false);
      setToast({ message: 'Error occurred while saving offer, try again', type: 'error' });
      return;
    }

    const newOfferId = insertedOffer.id;
    const updatedVendorOffers = [...(vendor.offers ?? []), newOfferId];
    const { error: updateError } = await supabase.from('users').update({ offers: updatedVendorOffers }).eq('id', vendor.id);
    if (updateError) {
      console.error(updateError);
      setIsLoadingOfferSave(false);
      setToast({ message: 'Error occurred while saving offer, try again', type: 'error' });
      return;
    }
    // Add notifications for loyalists
await createNotificationsForLoyalists(
  insertedOffer.id,
  insertedOffer.title,
  'offer',
  'created'
);
     try {
        await getUserInteraction({ recentPrice: newOffer.price, recentCurrency: newOffer.currency, recentCategory: newOffer.category, recentLocation: newOffer.location, recentTags: newOffer.tags || [] });
      } catch (error) {
         setToast({ message: 'A slight error occured.', type: 'error' });
      console.log('Failed to update user interactions.', error);
      }
    setIsLoadingOfferSave(false);
    setToast({ message: 'Offer has been saved successfully', type: 'success' });
    setVendor((prev) => prev ? { ...prev, offers: updatedVendorOffers } : null);
    setVendorOffers((prev) => [...prev, { ...offerToInsert, id: newOfferId, createdat: new Date().toISOString(), updatedat: new Date().toISOString() }]);
    mutateOffers();
    setIsCreatingOffer(false);
    setNewOffer(null);
    setMediaPreviews({});
    setMediaFiles([]);
  };

  // Cancel creating new offer
  const cancelCreateOffer = () => {
    setIsCreatingOffer(false);
    setNewOffer(null);
    setMediaPreviews({});
  };

  const deleteOffer = async (offerId: string | null) => {
    if (!isConfirm) {
      setIsConfirm(true);
      setOfferToDelete(offerId);
      return;
    }
    setIsLoadingConfirm(true);

    try {
      // Fetch the offer to get its media
      const { data: offer, error: fetchError } = await supabase
        .from('offers')
        .select('media')
        .eq('id', offerId)
        .single();

      if (fetchError) {
        console.error(fetchError);
        setIsLoadingConfirm(false);
        setToast({ message: 'Error fetching offer details, try again', type: 'error' });
        return;
      }

      // Delete each media file from storage
      if (offer?.media && offer.media.length > 0) {
        await Promise.all(
          offer.media.map(async (media: Media) => {
            if (media.url && media.url !== '/dummy.webp') {
              try {
                await removeMediaFromStorage(media.url);
              } catch (error) {
                console.error('Error removing media:', error);
                // Continue with deletion even if a media file fails to delete
              }
            }
          })
        );
      }

      // Delete the offer from the database
      const { error: deleteError } = await supabase
        .from('offers')
        .delete()
        .eq('id', offerId);

      if (deleteError) {
        console.error(deleteError);
        setIsLoadingConfirm(false);
        setToast({ message: 'Error occurred while deleting offer, try again', type: 'error' });
        return;
      }

      // Update the vendor's offers list
      const updatedVendorOffers = (vendor?.offers ?? []).filter((id) => id !== offerId);
      const { error: updateError } = await supabase
        .from('users')
        .update({ offers: updatedVendorOffers })
        .eq('id', vendor?.id);

      if (updateError) {
        console.error(updateError);
        setIsLoadingConfirm(false);
        setToast({ message: 'Error occurred while updating vendor offers, try again', type: 'error' });
        return;
      }

      setIsLoadingConfirm(false);
      setToast({ message: 'Offer and associated media have been successfully removed', type: 'success' });
      setVendor((prev) => prev ? { ...prev, offers: updatedVendorOffers } : null);
      setVendorOffers((prev) => prev.filter((o) => o.id !== offerId));
      setIsConfirm(false);
      setOfferToDelete(null);
      mutateOffers();
    } catch (error) {
      console.error(error);
      setIsLoadingConfirm(false);
      setToast({ message: 'Unexpected error occurred while deleting offer', type: 'error' });
    }
  };

  // Update media item
  const updateMedia = (index: number, field: keyof Media, value: string) => {
    setNewOffer((prev) => {
      if (!prev || !prev.media) return prev;
      const newMedia = [...prev.media];
      newMedia[index] = { ...newMedia[index], [field]: value };
      return { ...prev, media: newMedia };
    });
  };

  // Remove media item
  const removeMedia = (index: number) => {
    if (newOffer?.media && newOffer.media.length <= 3) {
      setToast({ message: 'Minimum of 3 media items (images or videos) allowed.', type: 'error' });
      return;
    }
    setNewOffer((prev) => {
      if (!prev || !prev.media) return prev;
      const newMedia = prev.media.filter((_, i) => i !== index);
      return { ...prev, media: newMedia };
    });
    setMediaPreviews((prev) => {
      const newPreviews = { ...prev };
      delete newPreviews[index];
      return newPreviews;
    });
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  // Add new media item
  const addMedia = () => {
    if (newOffer?.media && newOffer.media.length >= 5) {
      setToast({ message: 'Maximum of 5 media items (images or videos) allowed.', type: 'error' });
      return;
    }
    setNewOffer((prev) => {
      if (!prev) return prev;
      const newMedia = [...(prev.media || []), { type: 'image' as const, url: '/dummy.webp' }];
      return { ...prev, media: newMedia };
    });
    setMediaFiles((prev) => [...prev, null as unknown as File]);
  };

  useEffect(() => {
  console.log('isProcessingVideo:', isProcessingVideo);
}, [isProcessingVideo]);

// Handle file upload and validation
const handleFileUpload = async (index: number, file: File) => {
  const validImageTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
  const validVideoTypes = ['video/mp4', 'video/webm', 'video/ogg'];

  if (!validImageTypes.includes(file.type) && !validVideoTypes.includes(file.type)) {
    setToast({ message: 'Only images (JPEG, PNG, JPG, WEBP) or videos (MP4, WEBM, OGG) are allowed.', type: 'error' });
    return;
  }

  let processedFile = file;
  let isTrimmed = false;

  if (validVideoTypes.includes(file.type)) {
    setIsProcessingVideo({ index, value: true });
    try {
      const video = document.createElement('video');
      video.src = URL.createObjectURL(file);
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = () => resolve(null);
        video.onerror = () => reject(new Error('Error loading video metadata'));
      });
      const duration = video.duration;
      URL.revokeObjectURL(video.src);

      // Process video (convert to WebM and trim if needed)
      processedFile = await processVideo(file);
      if (duration > 15) {
        isTrimmed = true;
      }
    } catch (error) {
      setToast({
        message: error instanceof Error ? `Error processing video: ${error.message}` : 'Error processing video.',
        type: 'error',
      });
      setIsProcessingVideo({ index, value: false });
      return;
    } finally {
      setIsProcessingVideo({ index, value: false });
    }
  }

  const objectUrl = URL.createObjectURL(processedFile);
  setMediaPreviews((prev) => ({ ...prev, [index]: objectUrl }));
  setMediaFiles((prev) => {
    const newFiles = [...prev];
    newFiles[index] = processedFile;
    return newFiles;
  });
  updateMedia(index, 'url', objectUrl);
  updateMedia(index, 'type', validVideoTypes.includes(file.type) ? 'video' : 'image');

  if (isTrimmed) {
    setToast({ message: 'Video trimmed to 15 seconds.', type: 'success' });
  }
};

  // Handle banner upload and validation
  const handleBannerUpload = async (file: File) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      alert('Only images (JPEG, PNG, JPG, WEBP) are allowed.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setBannerUrl(objectUrl);
    setBannerFile(file);
    handleCustomize('banner', { type: 'image', url: objectUrl });
  };

  // Save user updates
  const handleSave = async () => {
    try {
      setIsLoadingSave(true);
      if (!vendor?.title || vendor.title.trim() === '') {
        setToast({ message: 'Title cannot be empty.', type: 'error' });
        return;
      }
      const sanitizedTitle = vendor.title.trim();
      if (sanitizedTitle.toLowerCase() === 'new') {
        setToast({ message: 'Title cannot be "new".', type: 'error' });
        return;
      }
      const validTitleRegex = /^[a-zA-Z0-9 ']+$/;
      if (!validTitleRegex.test(sanitizedTitle)) {
        setToast({ message: 'Title can only contain letters, numbers, spaces, and apostrophes.', type: 'error' });
        return;
      }
      if (sanitizedTitle !== originalTitle) {
        const { data: existingUsers, error: checkError } = await supabase
          .from('users')
          .select('id')
          .eq('title', sanitizedTitle);
        if (checkError) {
          console.error(checkError);
          setToast({ message: 'Error checking title uniqueness, try again.', type: 'error' });
          return;
        }
        if (existingUsers && existingUsers.length > 0 && existingUsers[0].id !== vendor.id) {
          setToast({ message: 'Title must be unique.', type: 'error' });
          return;
        }
      }
      const updates: Partial<User> = {
        title: sanitizedTitle ?? undefined, // Convert null to undefined
        fonts: vendor?.fonts ?? undefined, // Convert null to undefined
        colors: vendor?.colors ?? undefined, // Convert null to undefined
        about: vendor?.about ?? undefined, // Convert null to undefined
        hero: vendor?.hero ?? undefined, // Convert null to undefined
        footer: vendor?.footer ?? undefined, // Convert null to undefined
      };
      if (bannerFile) {
        const uploadedUrl = await uploadMedia(bannerFile);
        updates.banner = { type: 'image' as const, url: uploadedUrl };
      } else if (vendor?.banner) {
        updates.banner = vendor.banner ?? undefined; // Convert null to undefined
      }
      await updateUser(updates as Partial<CurrentUser>);
      setVendor((prev) => prev ? { ...prev, ...updates } : null);
      setToast({ message: 'Design saved successfully', type: 'success' })
      setIsEditing(false);
      setBannerFile(null);
      mutateVendor();
      if (vendor?.title !== originalTitle && vendor?.title) {
        router.push(`/${vendor.title.replace(/ /g, '%20')}`);
      }
    } catch (e) {
      console.error(e);
      setToast({ message: 'Error occured while saving brand page design, try again', type: 'error' })
    }
    finally {
      setIsLoadingSave(false);
    }
  };

  if (error || !vendor) {
    return (
     <ReturnableComponent/>
    )
  }

  const brandStyles = {
    ...(vendor.colors ?? {
      primary: '#4F7942',
      accent: '#ffae00',
      secondary: '#888888',
      topbar_background: '#ffffff',
      topbar_text: '#1a1a1a',
      body_background: '#f9f9f9',
      body_text: '#333333',
      hero_background: '#ffffff',
      hero_text: '#000000',
      brandname_text: '4F7942',
      button_text: '#ffffff'
    }),
    ...(vendor.fonts ?? {
      title: 'dirt',
      heading: 'bubbles',
      body: 'manrope',
      action: 'manrope'
    }),
  };

  // Filter offers by search keyword
  const filteredOffers = vendorOffers.filter((offer: Offer) =>
    (offer.tags ?? []).some((keyword: string) => keyword.toLowerCase().includes(searchKeyword.toLowerCase()))
  );

  // Social media icon mapping
  const socialMediaIcons: { [key: string]: ReactNode } = {
    Instagram: <FaInstagram className="text-2xl" />,
    Facebook: <FaFacebook className="text-2xl" />,
    LinkedIn: <FaLinkedin className="text-2xl" />,
    TikTok: <FaTiktok className="text-2xl" />,
    WhatsApp: <FaWhatsapp className="text-2xl" />,
    Snapchat: <FaSnapchat className="text-2xl" />,
    YouTube: <FaYoutube className="text-2xl" />,
    Twitter: <FaTwitter className="text-2xl" />,
  };

  const OfferSeeMoreCard = ({ onClick, isLoading }: { onClick: () => void; isLoading: boolean }) => (
    <div className="rounded-xl w-full overflow-hidden border-2 flex items-center justify-center h-48" style={{ borderColor: `${brandStyles.primary}20` }}>
      {isLoading ? (
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2" style={{ borderColor: brandStyles.primary }} />
          <span className="ml-2 text-sm">Loading...</span>
        </div>
      ) : (
        <button
          onClick={onClick}
          className="w-full h-full flex items-center justify-center text-sm font-medium hover:opacity-80 transition"
          style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
        >
          See More
        </button>
      )}
    </div>
  );

  const OfferSkeleton = () => (
    <div className="rounded-xl w-full overflow-hidden border-2 animate-pulse" style={{ borderColor: `${brandStyles.primary}20` }}>
      <div className="h-40 w-full bg-[var(--light)] rounded-t-xl" />
      <div className="p-3 space-y-2">
        <div className="h-4 bg-[var(--light)] rounded w-3/4" />
        <div className="flex items-center gap-1">
          <div className="h-3 bg-[var(--light)] rounded w-1/4" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 px-3 pb-3">
        <div className="h-6 w-20 bg-[var(--light)] rounded" />
        <div className="h-3 bg-[var(--light)] rounded w-1/6" />
      </div>
    </div>
  );

  const OfferList = ({
    offers,
    isLoading,
    loadMore,
    hasMore,
    isLoadingMore,
  }: {
    offers: Offer[];
    isLoading: boolean;
    loadMore: () => void;
    hasMore: boolean;
    isLoadingMore: boolean;
  }) => {
    const lastItemRef = useRef<HTMLDivElement>(null);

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
      <div className="grid max-sm:grid-cols-1 gap-5 grid-cols-4 max-lg:grid-cols-2 max-h-[700px] py-5 overflow-y-auto">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <OfferSkeleton key={i} />
          ))
        ) : offers.length > 0 ? (
          <>
            {offers.map((offer, index) => (
              <div key={offer.id} ref={index === offers.length - 1 ? lastItemRef : null} className="w-full overflow-hidden shadow-sm" style={{ background: brandStyles.secondary, borderRadius: `${vendor.hero?.buttonStyle}px` }}>
                {offer.media?.[0]?.type === 'video' ? (
                  <video src={offer.media[0].url} controls loop className="h-40 w-full object-cover rounded-t-xl" />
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
                  <h3 className="text-sm truncate font-bold" style={{ color: brandStyles.body_text }}>{offer.title ?? 'Untitled'}</h3>
                  <div className="flex items-center gap-1 flex-wrap">
                    <p className="text-xs font-bold flex items-center gap-1" style={{ color: brandStyles.accent }}>
                      <span className='rounded-3xl px-1' style={{ background: brandStyles.body_background }}>{getCurrencySymbol(offer.currency ?? 'NGN')}
                        {formatNumber(offer.price ?? 0)}</span> <span className='font-light' style={{ color: brandStyles.body_text }}>{offer.priceunit ?? ''}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 pb-3">
                  <span className='flex items-center gap-2'>
                    <Link
                      href={`/offer/${offer.id}`}
                      className="p-2 px-4 text-xs font-medium hover:opacity-80 transition"
                      style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                    >
                      View Details
                    </Link>
                    <IoIosRemoveCircleOutline onClick={() => deleteOffer(offer.id)} className='text-3xl cursor-pointer' style={{ color: brandStyles.accent }} />
                  </span>
                  <span className="flex items-center gap-1 text-[10px]" style={{ color: brandStyles.body_text }}>
                    <BsClock />
                    {moment(offer.updatedat).fromNow()}
                  </span>
                </div>
              </div>
            ))}
            {hasMore && (
              <OfferSeeMoreCard onClick={loadMore} isLoading={isLoadingMore} />
            )}
          </>
        ) : (
          <p className="text-center p-6 rounded-xl col-span-full max-w-xl mx-auto">No offers found.</p>
        )}
      </div>
    );
  };


  return (
    <div className="min-h-screen w-full flex flex-col max-w-[1600px] mx-auto" style={{ fontFamily: brandStyles.body, background: brandStyles.body_background, color: brandStyles.body_text }}>
      <ToastNote toast={toast} setToast={setToast} />
      <nav className="px-5 sm:px-25 py-5 sticky top-0 z-20 border-b border-[#88888830] bg-[var(--white)]" style={{ background: brandStyles.topbar_background, color: brandStyles.topbar_text }}>
        <div className="mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-semibold" style={{ fontFamily: brandStyles.title, color: brandStyles.brandname_text }}>{vendor.title}</h1>
          </div>
          <div className="hidden sm:flex items-center gap-4">
            <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
              {(vendor.loyalists ?? []).length} Loyalist{(vendor.loyalists ?? []).length !== 1 ? 's' : ''}
            </span>
            <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
              {vendor.ispremium ? <><ImPriceTag className='text-[var(--accent)]' /> VIP</> : <><GrStatusGood /> Basic</>}
            </span>
            {!isVendor ? (
              <button
                onClick={handlePatronize}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer flex items-center justify-center gap-2"
                style={{ color: isEditing ? brandStyles.topbar_text : brandStyles.button_text, background: (vendor.loyalists ?? []).includes(currentUserId ?? '') ? '#88888820' : brandStyles.primary, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {(vendor.loyalists ?? []).includes(currentUserId ?? '') ? 'Unpatronize' : 'Patronize'}
                {isLoadingPatronize && '..'}
              </button>
            ) : (
              <button
                ref={customizeButtonRef}
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                style={{ color: brandStyles.button_text, background: isEditing ? brandStyles.accent : brandStyles.primary, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {isEditing ? 'Cancel' : 'Customize'}
              </button>
            )}
            {isVendor && isEditing && (
              <button
                ref={customizeButtonRef}
                onClick={handleSave}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                style={{ color: brandStyles.button_text, background: brandStyles.primary, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {isLoadingSave ? 'Saving..' : 'Save'}
              </button>
            )}
          </div>
          <button className="sm:hidden p-2" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            <IoMenu className="text-2xl" />
          </button>
        </div>
        {isMenuOpen && (
          <div className="sm:hidden mt-4 flex flex-col gap-4 p-4 bg-[#88888810] rounded-lg">
            <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
              {(vendor.loyalists ?? []).length} Loyalist{(vendor.loyalists ?? []).length !== 1 ? 's' : ''}
            </span>
            <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
              {vendor.ispremium ? <><ImPriceTag className='text-[var(--accent)]' /> VIP</> : <><GrStatusGood /> Basic</>}
            </span>
            {!isVendor ? (
              <button
                onClick={handlePatronize}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer flex items-center justify-center gap-2"
                style={{ background: (vendor.loyalists ?? []).includes(currentUserId ?? '') ? '#88888820' : brandStyles.primary, color: isEditing ? brandStyles.topbar_text : brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {(vendor.loyalists ?? []).includes(currentUserId ?? '') ? 'Unpatronize' : 'Patronize'}
                {isLoadingPatronize && '..'}
              </button>
            ) : (
              <button
                ref={customizeButtonRef}
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer"
                style={{ background: isEditing ? '#88888820' : brandStyles.primary, fontFamily: brandStyles.action, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {isEditing ? 'Cancel' : 'Customize'}
              </button>
            )}
            {isVendor && isEditing && (
              <button
                ref={customizeButtonRef}
                onClick={handleSave}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer flex justify-center items-center gap-2"
                style={{ background: brandStyles.primary, color: brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {isLoadingSave ? 'Saving..' : 'Save'}
              </button>
            )}
          </div>
        )}
      </nav>

      <main className="flex-1 mx-auto w-full" style={{ background: brandStyles.body_background, color: brandStyles.body_text }}>
        <section style={{ background: brandStyles.hero_background }}>
          {vendor.hero?.layout === 'split' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center md:py-12">
              <div className="space-y-5 order-2 md:order-1 max-md:px-5 md:pl-25 max-md:flex max-md:flex-col max-md:items-center max-md:pb-5">
                <h2 className="text-4xl font-bold max-md:text-center" style={{ fontFamily: brandStyles.heading, color: brandStyles.primary }}>{vendor.hero.title}</h2>
                <p className="text-lg max-md:text-center max-w-lg" style={{ fontFamily: brandStyles.body }}>{vendor.hero.description}</p>
                <Link
                  href={vendor.hero.actionLink}
                  className="inline-block px-5 py-3 text-lg font-medium hover:opacity-80 transition"
                  style={{ background: brandStyles.primary, color: brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero.buttonStyle}px` }}
                >
                  {vendor.hero.actionText}
                </Link>
              </div>
              <div className={`md:h-[500px] h-[300px] order-1 md:order-2 ${vendor.hero.bannerStyle === 'rounded' || vendor.hero.bannerStyle === 'normal' ? 'md:mr-25 max-md:m-5' : ''}`}>
                <Image src={bannerUrl ? bannerUrl : vendor.banner?.url ?? '/dummy.webp'} alt={`${vendor.title} banner`} width={800} height={800} className='h-full' priority style={{ objectFit: vendor.hero?.bannerFit as React.CSSProperties["objectFit"], borderRadius: vendor.hero.bannerStyle.includes('rounded') ? '24px' : '0px' }} />
              </div>
            </div>
          ) : (
            <div className="relative min-h-[80vh] flex flex-col items-center justify-center">
              <Image className='w-full h-full max-h-[80vh] object-contain' src={bannerUrl ? bannerUrl : vendor.banner?.url ?? '/card-image.svg'} alt={`${vendor.title} banner`} width={800} height={800} priority style={{ objectFit: vendor.hero?.bannerFit as React.CSSProperties["objectFit"], }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center p-8 flex flex-col items-center justify-center" style={{ background: `${brandStyles.hero_background}cc`, width: vendor.hero?.bannerBlendWidth === 'full' ? '100%' : 'fit-content', height: vendor.hero?.bannerBlendWidth === 'full' ? '100%' : 'fit-content', borderRadius: vendor.hero?.bannerBlendWidth === 'fit' ? `${vendor.hero.buttonStyle}px` : '0px' }}>
                  <h2 className="text-4xl font-bold mb-4 max-w-2xl" style={{ fontFamily: brandStyles.heading, color: brandStyles.hero_text }}>{vendor.hero?.title}</h2>
                  <p className="text-lg mb-5 max-w-2xl" style={{ fontFamily: brandStyles.body, color: brandStyles.hero_text }}>{vendor.hero?.description}</p>
                  <Link
                    href={vendor.hero?.actionLink ?? '#'}
                    className="inline-block px-5 py-3 text-lg font-medium hover:opacity-80 transition"
                    style={{ background: brandStyles.primary, color: brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                  >
                    {vendor.hero?.actionText ?? 'Book Now'}
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="py-12 max-w-4xl w-full mx-auto px-5">
         {vendor.about? formattedText(vendor.about, brandStyles.accent)
         :
          <>
        <p className="font-semibold">Craft Your About Section</p>
        <p className="mt-2">Add a description to showcase your brand! Use these simple formatting options:</p>
        <ul className="list-disc list-inside text-left mt-2">
          <li><strong>Bold</strong>: Wrap text with **, e.g., **bold text**</li>
          <li><em>Italic</em>: Wrap text with *, e.g., *italic text*</li>
          <li><u>Underline</u>: Wrap text with _, e.g., _underline text_</li>
          <li><s>Strikethrough</s>: Wrap text with ~, e.g., ~strike text~</li>
          <li>Links: Add URLs, e.g., https://example.com</li>
          <li>Bullet lists: Start lines with -, e.g., - Item</li>
          <li>Numbered lists: Start lines with 1., 2., etc., e.g., 1. Step</li>
          <li>Alignment: Start with -center-, -left-, or -right- on a new line</li>
          <li>Indent: Use spaces or tabs before lines for nested content</li>
          <li>Headers: Use # for larger text, ## for 2x larger, ... , ... , ##### for largest, e.g., # Heading</li>
        </ul>
        <p className="mt-2">Example: -center-<br /># **Welcome** to our *brand*!<br />- Item 1<br />- Item 2</p>
      </>
         }
        </section>

        {isVendor && isEditing && (
          <div ref={sectionRef} className='h-[600px] max-sm:h-[400px] top-[50%] max-sm:top-[70%] border-2 border-[var(--dark)] transition-all w-full duration-300 ease-in-out left-[50%] fixed rounded-2xl overflow-y-auto max-w-[70%] flex justify-center max-sm:max-w-full bg-[var(--white)]' style={{ transform: 'translate(-50%, -50%)' }}>
            <CustomizeCard
              vendor={vendor}
              brandStyles={brandStyles}
              fontFamilies={fontFamilies}
              socialMediaPlatforms={socialMediaPlatforms}
              handleCustomize={handleCustomize}
              handleColorChange={handleColorChange}
              addSocialMedia={addSocialMedia}
              updateSocialMedia={updateSocialMedia}
              removeSocialMedia={removeSocialMedia}
              addBankAccount={addBankAccount} // Add this
      updateBankAccount={updateBankAccount} // Add this
      removeBankAccount={removeBankAccount} // Add this
              handleBannerUpload={handleBannerUpload}
              selectedThemeName={selectedThemeName}
              setSelectedThemeName={setSelectedThemeName}
              setToast={setToast}
            />
          </div>
        )}

        <section className="py-12 px-5 sm:px-25">
          {!isEditing && !isCreatingOffer && <div className="flex gap-4 mb-8 w-full mx-auto sticky z-1 top-20">
            <input
              type="text"
              id="search-bar"
              aria-label="Search for offers or needs by keywords"
              placeholder="Search keywords: cheap, peppery, insurance, free, rich, furniture, etc"
              onChange={(e) => debouncedSearch(e.target.value)}
              className="text-xs flex-1 p-3 outline-none max-w-lg"
              style={{ background: brandStyles.body_background, color: brandStyles.body_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px`, border: `1px solid ${vendor.colors?.primary}50` }}
            />
            {isVendor && (
              <button
                onClick={handleCreateNewOffer}
                className="p-3 px-5 text-sm font-medium hover:opacity-80 transition cursor-pointer"
                style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                Create
              </button>
            )}
          </div>}

          {isVendor && isCreatingOffer && newOffer && (
            <OffersEditCard
              newOffer={newOffer}
              setNewOffer={setNewOffer}
              brandStyles={brandStyles}
              vendor={vendor}
              mediaPreviews={mediaPreviews}
              handleFileUpload={handleFileUpload}
              removeMedia={removeMedia}
              addMedia={addMedia}
              saveNewOffer={saveNewOffer}
              isProcessingVideo={isProcessingVideo}
              cancelCreateOffer={cancelCreateOffer}
              loading={isLoadingOfferSave}
            />
          )}

          {!
            isCreatingOffer && <OfferList
              offers={filteredOffers}
              isLoading={isLoading}
              loadMore={() => {
                setIsLoadingMoreOffers(true);
                setOfferPage((prev) => prev + 1);
              }}
              hasMore={hasMoreOffers}
              isLoadingMore={isLoadingMoreOffers}
            />}
        </section>
      </main>

      <footer className="py-12 pb-20 px-5 sm:px-25" style={{ background: brandStyles.topbar_background || '#1a1a1a', color: brandStyles.topbar_text || '#ffffff' }}>
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className='flex flex-col gap-5'>
          <div>
            <h3 className="text-xl font-bold mb-4">Contact</h3>
            <p className="text-sm" style={{ fontFamily: brandStyles.body }}>Email: <a href={`mailto:${vendor.footer?.email}`} className="hover:underline">{vendor.footer?.email}</a></p>
            <p className="text-sm" style={{ fontFamily: brandStyles.body }}>Phone: <a href={`tel:${vendor.footer?.phone}`} className="hover:underline">{vendor.footer?.phone}</a></p>
          </div>
            <div>
            <h3 className="text-xl font-bold mb-4">{vendor.title}</h3>
            <p className="text-sm" style={{ fontFamily: brandStyles.body }}>© {moment(vendor.createdat).format('MMMM D, YYYY')}</p>
          </div>
          </div>
          <div>
            <h3 className="text-xl font-bold mb-4">Follow Us</h3>
            <div className="flex gap-4">
              {(vendor.footer?.socialMedia ?? []).map((sm: SocialMedia, index: number) => (
                <a key={index} href={sm.url} target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition">
                  {socialMediaIcons[sm.platform] || <FaTwitter className="text-2xl" />}
                </a>
              ))}
            </div>
          </div>
          <div>
           <h3 className="text-xl font-bold mb-4">Bank Accounts</h3>
      <div className="flex items-center gap-2 flex-wrap shadow-lg p-3" style={{border: `1px solid ${brandStyles.secondary}`, borderRadius: `${vendor.hero?.buttonStyle}px`}}>
        {(vendor.footer?.bankAccounts?? []).map((account: z.infer<typeof BankAccountSchema>, index: number) => {
          const bankImage = getBankImage(account.bank);
          return (
            <div key={index} className="flex items-center gap-2 text-sm rounded-xl w-fit" style={{ fontFamily: brandStyles.body }}>
              {bankImage.includes('/banks/') ? (
                <Image src={bankImage} alt={account.bank} width={100} height={100} className="w-10 h-10 object-contain" />
              ) : (
                <span className='font-semibold'>{account.bank}</span>
              )}
              <span>- <i style={{color: brandStyles.topbar_text}}>{account.name}</i> ({account.number})</span>
            </div>
          );
        })}
        {(vendor.footer?.bankAccounts ?? []).length === 0 && (
          <p className="text-sm" style={{ fontFamily: brandStyles.body }}>No bank accounts added.</p>
        )}
      </div>
      </div>
        </div>
      </footer>
      {currentUser &&
        <><div className="fixed z-10 flex bottom-5 w-full px-5 items-center gap-5 justify-between sm:justify-end">
          <ActionButton name="home" label="Market updates" id={currentUser?.title ?? 'new'} Icon={IoMdSquareOutline} />
          <ActionButton name="need" label="I need.." id={''} Icon={BiMessageSquareEdit} />
        </div>
          <NotificationIcon userId={currentUser?.id ?? null} />
        </>
      }
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this message?"
        onCancel={() => {
          setIsConfirm(false);
          setOfferToDelete(null);
        }}
        loading={isLoadingConfirm}
        onContinue={() => deleteOffer(offerToDelete!)}
      />
    </div>
  );
}

