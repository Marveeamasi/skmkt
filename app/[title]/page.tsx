'use client';

import { useState, useEffect, useRef, ReactNode, useCallback, useMemo } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import { User, Offer, Media, SocialMedia, HeroSection, Footer, Toast, NetworkInformation, NavigatorNetwork, getBankImage, BankAccountSchema, BankAccount, themes } from '@/types/index';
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
import { CurrentUser, useUser } from '@/context/UserContext';
import Confirm from '@/components/Confirm';
import ToastNote from '@/components/ToastNote';
import { useDebounce } from '@/utils/useDebounce';
import ReturnableComponent from '@/components/ReturnableComponent';
import z from 'zod';
import { processVideo } from '@/utils/videoUtils';
import { OfferList } from '@/components/OfferList';
import { IoIosPricetag } from 'react-icons/io';
import PremiumUserBtn from '@/components/PremiumUserBtn';
import { rateLimitThis } from '@/utils/rateLimitThis';
import { NotificationIcon } from '@/components/NotificationIcon';
import { ShareComponent } from '@/components/ShareComponent';

const getOnlineUsers = async (): Promise<Set<string>> => {
  return new Promise((resolve, reject) => {
    const channel = supabase.channel('presence-channel');
    channel
      .on('presence', { event: 'sync' }, () => {
        try {
          const state = channel.presenceState();
          const onlineUsers = new Set(Object.keys(state));
          resolve(onlineUsers);
        } catch (error) {
          reject(error);
        } finally {
          channel.unsubscribe();
        }
      })
      .subscribe((status, err) => {
        if (status !== 'SUBSCRIBED') {
          reject(err || new Error('Subscription failed'));
          channel.unsubscribe();
        }
      });
  });
};

export default function BrandPage() {
  const { title } = useParams();
  const router = useRouter();
  const { user: currentUser, updateUser, getUserInteraction } = useUser();
  const currentUserId = currentUser?.id;
  const [isConfirm, setIsConfirm] = useState(false);
  const [offerToDelete, setOfferToDelete] = useState<string | null>(null);
  const [vendor, setVendor] = useState<User | null>(null);
  const [vendorOffers, setVendorOffers] = useState<Offer[]>([]);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [isVendor, setIsVendor] = useState<boolean>(false);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const debouncedSearch = useDebounce(setSearchKeyword, 150);
  const [bannerUrl, setBannerUrl] = useState<string>('');
  const [isCreatingOffer, setIsCreatingOffer] = useState<boolean>(false);
  const [newOffer, setNewOffer] = useState<Partial<Offer> | null>(null);
  const [mediaPreviews, setMediaPreviews] = useState<{ [key: number]: string }>({});
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [selectedThemeName, setSelectedThemeName] = useState('Default');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [originalTitle, setOriginalTitle] = useState<string | null>(null);
  const [isLoadingPatronize, setIsLoadingPatronize] = useState<boolean>(false);
  const [isLoadingSave, setIsLoadingSave] = useState<boolean>(false);
  const [isLoadingConfirm, setIsLoadingConfirm] = useState<boolean>(false);
  const [isLoadingOfferSave, setIsLoadingOfferSave] = useState<boolean>(false);
  const [defaultTheme, setDefaultTheme] = useState({
    name: 'Default',
    colors: themes[0].colors,
    fonts: themes[0].fonts,
    hero: themes[0].hero,
  });
  const [oldVendor, setOldVendor] = useState<User | null>(null);
  const [isChangesMade, setIsChangesMade] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [userLoaded, setUserLoaded] = useState<boolean>(false);
  const prevNetworkStatus = useRef<'online' | 'offline'>(navigator.onLine ? 'online' : 'offline');
  const [isProcessingVideo, setIsProcessingVideo] = useState<{ index: number; value: boolean }>({ index: -1, value: false });
  const visitCounted = useRef(false);
  const normalizedTitle = typeof title === 'string' ? decodeURIComponent(title) : (Array.isArray(title) ? decodeURIComponent(title[0]) : '');
  const isNewBrand = normalizedTitle.toLowerCase() === 'new';

  const socialMediaPlatforms = ['Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'WhatsApp', 'Snapchat', 'YouTube', 'Twitter'];
  const fontFamilies = [
    'bungee', 'caveat', 'comfortaa', 'comic', 'edu', 'inter', 'lexend', 'londrina',
    'luckiest', 'manrope', 'manufacturing', 'montserrat', 'newsreader',
    'opensans', 'oswald', 'outfit', 'oxygen', 'pacifico', 'permanent', 'poppins',
    'quicksand', 'roboto', 'bubbles', 'dirt', 'doodle', 'share', 'source',
    'square', 'twinkle', 'urbanist', 'work', 'zilla', 'merriweather', 'playfair', 'lobster',
  ];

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
      dedupingInterval: 60000,
      fallback: null,
    }
  );

  const { data: fetchedOffers, error: offersError, mutate: mutateOffers } = useSupabaseQuery<Offer[]>(
    vendor ? `offers_for_${vendor.id}` : '',
    async () => {
      const { data, error } = await supabase
        .from('offers')
        .select('*')
        .eq('vendorid', vendor!.id)
        .order('updatedat', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    {
      enabled: !!vendor?.id && isOnline,
      subscription: { table: 'offers', event: '*', filter: `vendorid=eq.${vendor?.id}` },
      dedupingInterval: 60000,
      fallback: [],
    }
  );

  useEffect(() => {
    if (offersError) {
      setToast({ message: 'Error fetching offers.', type: 'error' });
      setIsLoading(false);
    } else if (fetchedOffers) {
      setVendorOffers(fetchedOffers);
      setIsLoading(false);
    }
  }, [fetchedOffers, offersError]);

  useEffect(() => {
    const getConnection = (): NetworkInformation | null => {
      const nav = navigator as NavigatorNetwork;
      return nav.connection || nav.mozConnection || nav.webkitConnection || null;
    };

    const updateNetworkStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      const currentStatus = !online ? 'offline' : 'online';
      if (currentStatus !== prevNetworkStatus.current && userLoaded) {
        if (currentStatus === 'offline') {
          setToast({ message: 'You are offline. Showing cached data.', type: 'info' });
        } else {
          setToast({ message: 'You are back online! Refreshing data.', type: 'info' });
          mutateVendor();
          mutateOffers();
        }
        prevNetworkStatus.current = currentStatus;
      }
    };

    updateNetworkStatus();
    window.addEventListener('online', updateNetworkStatus);
    window.removeEventListener('offline', updateNetworkStatus);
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
  }, [userLoaded, mutateVendor, mutateOffers]);

  useEffect(() => {
    if (currentUser !== undefined) {
      setUserLoaded(true);
    }
  }, [currentUser]);

  useEffect(() => {
    if (isNewBrand && userLoaded && !currentUserId && isOnline) {
      router.push(`/login?redirect=${encodeURIComponent(normalizedTitle)}`);
      return;
    }

    if (fetchedVendor) {
      if (isNewBrand && fetchedVendor.title) {
        router.replace(`/${encodeURIComponent(fetchedVendor.title)}`);
        setToast({ message: 'Congrats on starting your own brand page', type: 'success' });
        return;
      }
      const vendorToSet = isNewBrand
        ? {
            ...fetchedVendor,
            title: 'My Brand',
            banner: { type: 'image' as const, url: '/dummy.webp' },
            colors: {
              primary: '#4F7942',
              accent: '#ffae00',
              secondary: '#ededed',
              topbar_background: '#f0fff7',
              topbar_text: '#1a1a1a',
              body_background: '#ffffff',
              body_text: '#333333',
              hero_background: '#f0fff7',
              hero_text: '#000000',
              brandname_text: '#4F7942',
              button_text: '#ffffff',
            },
            fonts: { title: 'caveat', heading: 'caveat', body: 'manrope', action: 'manrope' },
            about: `-center-
##### **About Us**
# **Welcome** to our *brand*!

At _Our Place_, we believe in **designing spaces** that inspire people to live better.  
We started with one goal: to make stylish living accessible for everyone.  

-right-
~Overpriced luxury should not define good design.~  
Instead, we focus on **affordable elegance** and timeless quality.  

-left-
## Our Values  
- **Creativity**: We bring fresh ideas to every product.  
- *Sustainability*: We care about the planet.  
- _Integrity_: We do what we promise.  

### What We Offer
1. **Furniture Collections**  
   - Sofas  
   - Tables  
   - Chairs  
   - Lighting  

   (Yes, even custom designs if you ask nicely!)  

2. **Interior Design Services**  
   - From small apartments to large offices.  
   - Personal consultations with our experts.  

3. **Community Workshops**  
   - Learn DIY hacks.  
   - Meet other design lovers.  

-center-
## Why Choose Us?
Because your home deserves more than just furniture — it deserves a *story*.  

-left-
### Get Connected
Check out our work at ${process.env.NEXT_PUBLIC_APP_URL}  
Or reach us anytime at _hello@email.com_ ✨  

-right-
##### Thank you for trusting **us** — where style meets comfort.
`,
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
              bannerStyle: 'normal full',
              bannerFit: 'cover',
            },
            footer: {
              email: fetchedVendor.email,
              phone: '+234-000-000-0000',
              socialMedia: [],
              bankAccounts: [],
            },
            offerdisplay: 'grid',
            offerhover: 'none',
            sub: 'weekly',
            subbed: false,
            visits: 0,
            sub_type: 'gifted',
            sub_expiry: '',
            payment_status: 'pending',
            payment_ref: '',
          }
        : fetchedVendor;
      setVendor(vendorToSet);
      setOldVendor(vendorToSet);
      setDefaultTheme({
        name: 'Default',
        colors: vendorToSet?.colors ?? themes[0].colors,
        fonts: vendorToSet?.fonts ?? themes[0].fonts,
        hero: vendorToSet?.hero ?? themes[0].hero,
      });
      setIsVendor(currentUserId ? fetchedVendor.id === currentUserId : false);
      setOriginalTitle(fetchedVendor.title);
      setIsLoading(false);
    } else if (!isNewBrand && fetchedVendor === null && userLoaded && isOnline) {
      notFound();
    } else if (isNewBrand && userLoaded && currentUserId) {
      const vendorToSet = {
        id: currentUserId,
        title: 'My Brand',
        email: currentUser?.email || '',
        createdat: new Date().toISOString(),
        banner: { type: 'image' as const, url: '/dummy.webp' },
        colors: {
          primary: '#4F7942',
          accent: '#ffae00',
          secondary: '#ededed',
          topbar_background: '#f0fff7',
          topbar_text: '#1a1a1a',
          body_background: '#ffffff',
          body_text: '#333333',
          hero_background: '#f0fff7',
          hero_text: '#000000',
          brandname_text: '#4F7942',
          button_text: '#ffffff',
        },
        fonts: { title: 'caveat', heading: 'caveat', body: 'manrope', action: 'manrope' },
        about: `-center-
##### **About Us**
# **Welcome** to our *brand*!

At _Our Place_, we believe in **designing spaces** that inspire people to live better.  
We started with one goal: to make stylish living accessible for everyone.  

-right-
~Overpriced luxury should not define good design.~  
Instead, we focus on **affordable elegance** and timeless quality.  

-left-
## Our Values  
- **Creativity**: We bring fresh ideas to every product.  
- *Sustainability*: We care about the planet.  
- _Integrity_: We do what we promise.  

### What We Offer
1. **Furniture Collections**  
   - Sofas  
   - Tables  
   - Chairs  
   - Lighting  

   (Yes, even custom designs if you ask nicely!)  

2. **Interior Design Services**  
   - From small apartments to large offices.  
   - Personal consultations with our experts.  

3. **Community Workshops**  
   - Learn DIY hacks.  
   - Meet other design lovers.  

-center-
## Why Choose Us?
Because your home deserves more than just furniture — it deserves a *story*.  

-left-
### Get Connected
Check out our work at ${process.env.NEXT_PUBLIC_APP_URL}  
Or reach us anytime at _hello@email.com_ ✨  

-right-
##### Thank you for trusting **us** — where style meets comfort.
`,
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
          bannerStyle: 'normal full',
          bannerFit: 'cover',
        },
        footer: {
          email: currentUser?.email || '',
          phone: '+234-000-000-0000',
          socialMedia: [],
          bankAccounts: [],
        },
        country: currentUser?.country || 'Nigeria',
        updatedat: new Date().toISOString(),
        offerdisplay: 'grid',
        offerhover: 'none',
        sub: 'weekly',
        subbed: false,
        visits: 0,
        sub_type: 'gifted',
        sub_expiry: '',
        payment_status: 'pending',
        payment_ref: '',
      };
      setVendor(vendorToSet);
      setOldVendor(vendorToSet);
      setDefaultTheme({
        name: 'Default',
        colors: vendorToSet.colors,
        fonts: vendorToSet.fonts,
        hero: vendorToSet.hero,
      });
      setIsVendor(true);
      setOriginalTitle(vendorToSet.title);
      setIsLoading(false);
    }
  }, [fetchedVendor, isNewBrand, userLoaded, currentUserId, currentUser?.email, currentUser?.country, router]);

  useEffect(() => {
    if (vendor && userLoaded && !visitCounted.current && currentUserId !== vendor.id && isOnline) {
      visitCounted.current = true;
      const updateVisits = async () => {
        try {
          const { data: currentVendor, error: fetchError } = await supabase
            .from('users')
            .select('visits')
            .eq('id', vendor.id)
            .single();
          if (fetchError) {
            setToast({ message: 'Error tracking visit.', type: 'error' });
            return;
          }
          const newVisits = (currentVendor.visits || 0) + 1;
          const { error: updateError } = await supabase
            .from('users')
            .update({ visits: newVisits })
            .eq('id', vendor.id);
          if (updateError) {
            setToast({ message: 'Error tracking visit.', type: 'error' });
            return;
          }
          setVendor((prev) => (prev ? { ...prev, visits: newVisits } : null));
          mutateVendor();
        } catch (error) {
          setToast({ message: 'Unexpected error tracking visit.', type: 'error' });
        }
      };
      updateVisits();
    }
  }, [vendor, userLoaded, currentUserId, isOnline, mutateVendor]);

  useEffect(() => {
    if (vendorQueryError && userLoaded && isOnline) {
      if (!isNewBrand) {
        notFound();
      } else {
        setToast({ message: 'Error loading brand page.', type: 'error' });
      }
      setIsLoading(false);
    }
  }, [vendorQueryError, userLoaded, isNewBrand, isOnline]);

  const handlePatronize = useCallback(async () => {
    if (!vendor || !currentUserId) {
      router.push(`/login?redirect=${encodeURIComponent(normalizedTitle)}`);
      return;
    }
    rateLimitThis(1, 3000, 'patronize_action');
    const isPatron = vendor.loyalists?.includes(currentUserId) ?? false;
    const updatedLoyalists = isPatron
      ? vendor.loyalists?.filter((id: string) => id !== currentUserId) ?? []
      : [...(vendor.loyalists ?? []), currentUserId];
    const prevLoyalists = vendor.loyalists;
    setVendor((prev) => (prev ? { ...prev, loyalists: updatedLoyalists } : null));
    setIsLoadingPatronize(true);

    const updates: Partial<User> = { loyalists: updatedLoyalists };
    if (!isPatron && updatedLoyalists.length >= 100) {
      updates.ispremium = true;
      updates.subbed = false;
    }

    try {
      const { error } = await supabase.from('users').update(updates).eq('id', vendor.id);
      if (error) {
        setVendor((prev) => (prev ? { ...prev, loyalists: prevLoyalists } : null));
        setToast({ message: 'Following failed, please try again.', type: 'error' });
        throw error;
      }
      setToast({
        message: `You are ${isPatron ? 'no longer' : 'now'} a loyalist of ${vendor.title}`,
        type: 'success',
      });
      if (!isPatron && updatedLoyalists.length >= 100) {
        setVendor((prev) => (prev ? { ...prev, ispremium: true, subbed: false } : null));
      }
      mutateVendor();
    } catch (error) {
      setToast({ message: 'Unexpected error during patronize action.', type: 'error' });
    } finally {
      setIsLoadingPatronize(false);
    }
  }, [vendor, currentUserId, normalizedTitle, router, mutateVendor]);

  const handleCustomize = useCallback((field: string, value: string | Media | SocialMedia[] | HeroSection | Footer) => {
    setIsChangesMade(true);
    if (!vendor) return;
    if (field === 'title') {
      const sanitizedTitle = (value as string).trim();
      if (sanitizedTitle.toLowerCase() === 'new') {
        setToast({ message: 'Title cannot be "new".', type: 'error' });
        return;
      }
      setVendor((prev) => (prev ? { ...prev, title: sanitizedTitle } : null));
    } else if (field === 'about') {
      setVendor((prev) => (prev ? { ...prev, about: value as string } : null));
    } else if (field === 'offerdisplay') {
      setVendor((prev) => (prev ? { ...prev, offerdisplay: value as string } : null));
    } else if (field === 'offerhover') {
      setVendor((prev) => (prev ? { ...prev, offerhover: value as string } : null));
    } else if (field === 'banner') {
      setVendor((prev) => (prev ? { ...prev, banner: value as Media } : null));
    } else if (field.startsWith('color')) {
      const colorKey = field.split('-')[1] as keyof User['colors'];
      setVendor((prev) => (prev && prev.colors ? { ...prev, colors: { ...prev.colors, [colorKey]: value } } : null));
    } else if (field.startsWith('font')) {
      const fontKey = field.split('-')[1] as keyof User['fonts'];
      setVendor((prev) => (prev && prev.fonts ? { ...prev, fonts: { ...prev.fonts, [fontKey]: value } } : null));
    } else if (field === 'hero') {
      setVendor((prev) => (prev ? { ...prev, hero: value as HeroSection } : null));
    } else if (field === 'footer') {
      setVendor((prev) => (prev ? { ...prev, footer: value as Footer } : null));
    }
  }, [vendor]);

  const handleColorChange = useCallback((key: string, value: string) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      handleCustomize(`color-${key}`, value);
    }, 100);
  }, [handleCustomize]);

  const addSocialMedia = useCallback(() => {
    setVendor((prev) => {
      if (!prev || !prev.footer) return prev;
      return {
        ...prev,
        footer: {
          ...prev.footer,
          socialMedia: [...(prev.footer.socialMedia ?? []), { platform: socialMediaPlatforms[0], url: '' }],
        },
      };
    });
    setIsChangesMade(true);
  }, []);

  const updateSocialMedia = useCallback((index: number, field: keyof SocialMedia, value: string) => {
    setVendor((prev) => {
      if (!prev || !prev.footer) return prev;
      const newSocialMedia = [...(prev.footer.socialMedia ?? [])];
      newSocialMedia[index] = { ...newSocialMedia[index], [field]: value };
      return { ...prev, footer: { ...prev.footer, socialMedia: newSocialMedia } };
    });
    setIsChangesMade(true);
  }, []);

  const removeSocialMedia = useCallback((index: number) => {
    setVendor((prev) => {
      if (!prev || !prev.footer) return prev;
      const newSocialMedia = (prev.footer.socialMedia ?? []).filter((_, i) => i !== index);
      return { ...prev, footer: { ...prev.footer, socialMedia: newSocialMedia } };
    });
    setIsChangesMade(true);
  }, []);

  const addBankAccount = useCallback(() => {
    setVendor((prev) => {
      if (!prev || !prev.footer) return prev;
      return {
        ...prev,
        footer: {
          ...prev.footer,
          bankAccounts: [...(prev.footer.bankAccounts ?? []), { name: '', number: 0, bank: '' }],
        },
      };
    });
    setIsChangesMade(true);
  }, []);

  const updateBankAccount = useCallback((index: number, field: keyof BankAccount, value: string | number) => {
    setVendor((prev) => {
      if (!prev || !prev.footer) return prev;
      const newBankAccounts = [...(prev.footer.bankAccounts ?? [])];
      newBankAccounts[index] = { ...newBankAccounts[index], [field]: value };
      return { ...prev, footer: { ...prev.footer, bankAccounts: newBankAccounts } };
    });
    setIsChangesMade(true);
  }, []);

  const removeBankAccount = useCallback((index: number) => {
    setVendor((prev) => {
      if (!prev || !prev.footer) return prev;
      const newBankAccounts = (prev.footer.bankAccounts ?? []).filter((_, i) => i !== index);
      return { ...prev, footer: { ...prev.footer, bankAccounts: newBankAccounts } };
    });
    setIsChangesMade(true);
  }, []);

  const handleCreateNewOffer = useCallback(() => {
    rateLimitThis(1, 3000, 'create_new_offer');
    const newOfferId = `offer${Date.now()}`;
    const defaultOffer: Partial<Offer> = {
      id: newOfferId,
      title: 'New Offer',
      description: 'New offer description',
      category: null,
      price: 0,
      priceunit: 'per unit',
      currency: currentUser?.country === 'Nigeria' ? 'NGN' : 'USD',
      location: '',
      vendorid: currentUserId,
      media: [
        { type: 'image' as const, url: '/dummy.webp' },
        { type: 'image' as const, url: '/dummy.webp' },
        { type: 'image' as const, url: '/dummy.webp' },
      ],
      tags: [],
      approvals: [],
      commentlength: 0,
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
      is_service: false,
    };
    setNewOffer(defaultOffer);
    setIsCreatingOffer(true);
  }, [currentUserId, currentUser?.country]);

  const createNotifications = useCallback(
    async (itemId: string, itemTitle: string, itemType: 'offer' | 'need', action: 'created' | 'updated', offerCategory: string, offerTags: string[], offerLocation: string) => {
      try {
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('loyalists, ispremium, subbed')
          .eq('id', vendor?.id)
          .single();
        if (userError) throw userError;

        let targetUsers: string[] = userData?.loyalists || [];
        if (userData?.ispremium && userData?.subbed) {
          const { data: matchedUsers, error: interactionError } = await supabase
            .from('users')
            .select('id')
            .or(`recentCategory.eq.${offerCategory},recentTags.ov.{${offerTags.join(',')}}`, { referencedTable: 'interactions' });
          if (interactionError) throw interactionError;

          const { data: matchedNeeds, error: needsError } = await supabase
            .from('needs')
            .select('customerid')
            .eq('category', offerCategory)
            .containedBy('tags', offerTags)
            .ilike('location', `%${offerLocation}%`);
          if (needsError) throw needsError;

          const matchedUserIds = matchedUsers?.map((u) => u.id) || [];
          const matchedNeedCustomerIds = matchedNeeds?.map((n) => n.customerid) || [];
          targetUsers = [...new Set([...targetUsers, ...matchedUserIds, ...matchedNeedCustomerIds])].filter((id) => id !== vendor?.id);
        }

        if (targetUsers.length === 0) return;

        const notifications = targetUsers.map((userId: string) => ({
          userid: userId,
          type: 'others',
          itemid: itemId,
          senderid: vendor?.id,
          message: `${itemType === 'offer' ? 'Offer' : 'Need'} ${action}: ${itemTitle}`,
          isread: false,
          createdat: new Date().toISOString(),
          itemtype: itemType,
        }));

        const { error: notificationError } = await supabase.from('notifications').insert(notifications);
        if (notificationError) throw notificationError;

        let onlineUsers: Set<string> = new Set();
        try {
          onlineUsers = await getOnlineUsers();
        } catch (error) {
          setToast({ message: 'Error checking online users.', type: 'error' });
        }

        for (const userId of targetUsers) {
          if (!onlineUsers.has(userId)) {
            const { data: recipientData, error: recipientError } = await supabase
              .from('users')
              .select('email')
              .eq('id', userId)
              .single();
            if (recipientError) continue;

            const emailText = `An offer you might be interested in, "${itemTitle}", has been ${action} by ${vendor?.title || 'Someone'}. View it at ${process.env.NEXT_PUBLIC_APP_URL}/offer/${itemId}.`;
            const emailHtml = `
              <div style="font-family: Arial, sans-serif; padding: 20px;">
                <h1>Offer ${action.charAt(0).toUpperCase() + action.slice(1)} Notification</h1>
                <p>An offer you might be interested in, "<strong>${itemTitle}</strong>", has been ${action} by <strong>${vendor?.title || 'Someone'}</strong>.</p>
                <p>
                  <a href="${process.env.NEXT_PUBLIC_APP_URL}/offer/${itemId}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                    View Offer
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
                  to: recipientData.email,
                  subject: `Offer ${action.charAt(0).toUpperCase() + action.slice(1)}: ${itemTitle}`,
                  text: emailText,
                  html: emailHtml,
                }),
              });
            } catch (emailError) {
              setToast({ message: `Notification sent, but email to ${recipientData.email} failed.`, type: 'info' });
            }
          }
        }
      } catch (error) {
        setToast({ message: 'Error creating notifications.', type: 'error' });
      }
    },
    [vendor?.id, vendor?.title, setToast]
  );

  const saveNewOffer = useCallback(async () => {
    rateLimitThis(1, 5000, 'save_new_offer');
    if (!newOffer || !vendor) {
      setToast({ message: 'Invalid offer or vendor data.', type: 'error' });
      return;
    }

    if (
      !newOffer.title ||
      newOffer.title === 'New Offer' ||
      !newOffer.description ||
      newOffer.description === 'New offer description' ||
      newOffer.price === 0 ||
      !newOffer.location ||
      newOffer.media?.some((m) => !m.url || m.url === '/dummy.webp')
    ) {
      setToast({ message: 'Please fill in all required fields with valid values.', type: 'error' });
      return;
    }

    setIsLoadingOfferSave(true);

    const videoCount = newOffer.media?.filter((m) => m.type === 'video').length ?? 0;
    if (videoCount > 1) {
      setToast({ message: 'Maximum of 1 video allowed.', type: 'error' });
      setIsLoadingOfferSave(false);
      return;
    }

    const maxMedia = vendor.ispremium ? 10 : 5;
    if (newOffer.media?.length < 3 || newOffer.media?.length > maxMedia) {
      setToast({ message: `Please add between 3 and ${maxMedia} media items.`, type: 'error' });
      setIsLoadingOfferSave(false);
      return;
    }

    try {
      const uploadedMedia = await Promise.all(
        newOffer.media?.map(async (m, i) => {
          if (mediaFiles[i] && m.url !== '/dummy.webp') {
            const formData = new FormData();
            formData.append('file', mediaFiles[i]);
            const response = await fetch('/api/upload', {
              method: 'POST',
              body: formData,
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'Failed to upload media');
            return { type: m.type as 'image' | 'video', url: data.url };
          }
          return m;
        }) ?? []
      );

      const offerToInsert: Omit<Offer, 'id' | 'createdat' | 'updatedat' | 'old_price'> = {
        vendorid: vendor.id,
        title: newOffer.title ?? 'My offer',
        description: newOffer.description ?? '',
        category: newOffer.category ?? null,
        price: newOffer.price ?? 0,
        priceunit: newOffer.priceunit ?? 'per unit',
        currency: newOffer.currency ?? (currentUser?.country === 'Nigeria' ? 'NGN' : 'USD'),
        location: newOffer.location ?? '',
        media: uploadedMedia,
        approvals: newOffer.approvals ?? [],
        disapprovals: newOffer.disapprovals ?? [],
        commentlength: newOffer.commentlength ?? 0,
        tags: newOffer.tags ?? [],
        is_premium: newOffer.is_premium ?? false,
        premium_features: newOffer.premium_features ?? [],
        premium_payment_ref: newOffer.premium_payment_ref ?? '',
        is_service: newOffer.is_service ?? false,
      };

      const { data: insertedOffer, error: insertError } = await supabase.from('offers').insert(offerToInsert).select().single();
      if (insertError) {
        setToast({ message: 'Error saving offer.', type: 'error' });
        throw insertError;
      }

      const newOfferId = insertedOffer.id;
      const updatedVendorOffers = [...(vendor.offers ?? []), newOfferId];
      const { error: updateError } = await supabase.from('users').update({ offers: updatedVendorOffers }).eq('id', vendor.id);
      if (updateError) {
        setToast({ message: 'Error updating vendor offers.', type: 'error' });
        throw updateError;
      }

      await createNotifications(
        insertedOffer.id,
        insertedOffer.title,
        'offer',
        'created',
        offerToInsert.category || '',
        offerToInsert.tags || [],
        offerToInsert.location || ''
      );

      await getUserInteraction({
        recentPrice: newOffer.price,
        recentCurrency: newOffer.currency,
        recentCategory: newOffer.category,
        recentLocation: newOffer.location,
        recentTags: newOffer.tags || [],
      });

      setVendor((prev) => (prev ? { ...prev, offers: updatedVendorOffers } : null));
      setVendorOffers((prev) => [...prev, { ...offerToInsert, id: newOfferId, createdat: new Date().toISOString(), updatedat: new Date().toISOString(), old_price: null }]);
      setToast({ message: 'Offer saved successfully.', type: 'success' });
      setIsCreatingOffer(false);
      setNewOffer(null);
      setMediaPreviews({});
      setMediaFiles([]);
      mutateOffers();
    } catch (error) {
      setToast({ message: 'Unexpected error saving offer.', type: 'error' });
    } finally {
      setIsLoadingOfferSave(false);
    }
  }, [newOffer, vendor, mediaFiles, currentUser?.country, createNotifications, getUserInteraction, mutateOffers]);

  const cancelCreateOffer = useCallback(() => {
    setIsCreatingOffer(false);
    setNewOffer(null);
    setMediaPreviews({});
    setMediaFiles([]);
  }, []);

  const deleteOffer = useCallback(async (offerId: string | null) => {
    if (!offerId) return;
    if (!isConfirm) {
      setIsConfirm(true);
      setOfferToDelete(offerId);
      return;
    }
    rateLimitThis(1, 5000, 'delete_offer');
    setIsLoadingConfirm(true);

    try {
      const { data: offer, error: fetchError } = await supabase
        .from('offers')
        .select('media')
        .eq('id', offerId)
        .single();
      if (fetchError) {
        setToast({ message: 'Error fetching offer details.', type: 'error' });
        throw fetchError;
      }

      if (offer?.media && offer.media.length > 0) {
        await Promise.all(
          offer.media.map(async (media: Media) => {
            if (media.url && media.url !== '/dummy.webp') {
              try {
                const response = await fetch('/api/upload', {
                  method: 'DELETE',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ url: media.url }),
                });
                const data = await response.json();
                if (!response.ok) {
                  throw new Error(data.error || 'Failed to delete media');
                }
              } catch (error) {
                console.error('Error removing media:', error);
              }
            }
          })
        );
      }

      const { error: deleteError } = await supabase.from('offers').delete().eq('id', offerId);
      if (deleteError) {
        setToast({ message: 'Error deleting offer.', type: 'error' });
        throw deleteError;
      }

      const updatedVendorOffers = (vendor?.offers ?? []).filter((id) => id !== offerId);
      const { error: updateError } = await supabase.from('users').update({ offers: updatedVendorOffers }).eq('id', vendor?.id);
      if (updateError) {
        setToast({ message: 'Error updating vendor offers.', type: 'error' });
        throw updateError;
      }

      setVendor((prev) => (prev ? { ...prev, offers: updatedVendorOffers } : null));
      setVendorOffers((prev) => prev.filter((o) => o.id !== offerId));
      setToast({ message: 'Offer deleted successfully.', type: 'success' });
      setIsConfirm(false);
      setOfferToDelete(null);
      mutateOffers();
    } catch (error) {
      setToast({ message: 'Unexpected error deleting offer.', type: 'error' });
    } finally {
      setIsLoadingConfirm(false);
    }
  }, [vendor, isConfirm, mutateOffers]);

  const updateMedia = useCallback((index: number, field: keyof Media, value: string) => {
    setNewOffer((prev) => {
      if (!prev || !prev.media) return prev;
      const newMedia = [...prev.media];
      newMedia[index] = { ...newMedia[index], [field]: value };
      return { ...prev, media: newMedia };
    });
  }, []);

  const removeMedia = useCallback((index: number) => {
    if (newOffer?.media && newOffer.media.length <= 3) {
      setToast({ message: 'Minimum of 3 media items required.', type: 'error' });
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
  }, [newOffer]);

  const addMedia = useCallback(() => {
    const maxMedia = vendor?.ispremium ? 10 : 5;
    if (newOffer?.media && newOffer.media.length >= maxMedia) {
      setToast({ message: `Maximum of ${maxMedia} media items allowed.`, type: 'error' });
      return;
    }
    setNewOffer((prev) => {
      if (!prev) return prev;
      const newMedia = [...(prev.media || []), { type: 'image' as const, url: '/dummy.webp' }];
      return { ...prev, media: newMedia };
    });
    setMediaFiles((prev) => [...prev, null as unknown as File]);
  }, [newOffer, vendor?.ispremium]);

  const handleFileUpload = useCallback(
    async (index: number, file: File) => {
      const validImageTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
      const validVideoTypes = ['video/mp4', 'video/webm', 'video/ogg'];

      if (!validImageTypes.includes(file.type) && !validVideoTypes.includes(file.type)) {
        setToast({ message: 'Only JPEG, PNG, JPG, WEBP images or MP4, WEBM, OGG videos allowed.', type: 'error' });
        return;
      }

      if (file.type.startsWith('video') && !vendor?.ispremium) {
        setToast({ message: 'Video uploads require a premium account.', type: 'error' });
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

          processedFile = await processVideo(file);
          if (duration > 15) {
            isTrimmed = true;
          }
        } catch (error) {
          setToast({ message: `Error processing video: ${error instanceof Error ? error.message : 'Unknown error'}`, type: 'error' });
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
    },
    [vendor?.ispremium, updateMedia]
  );

  const handleBannerUpload = useCallback(
    async (file: File) => {
      setIsChangesMade(true);
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        setToast({ message: 'Only JPEG, PNG, JPG, WEBP images allowed.', type: 'error' });
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      setBannerUrl(objectUrl);
      setBannerFile(file);
      handleCustomize('banner', { type: 'image', url: objectUrl });
    },
    [handleCustomize]
  );

  const handleSave = useCallback(async () => {
    rateLimitThis(1, 5000, 'save_brand_page');
    if (!vendor) {
      setToast({ message: 'No vendor data to save.', type: 'error' });
      return;
    }

    setIsLoadingSave(true);
    try {
      const sanitizedTitle = vendor.title?.trim();
      if (!sanitizedTitle || sanitizedTitle.length < 3) {
        setToast({ message: 'Title must be at least 3 characters.', type: 'error' });
        return;
      }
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
          setToast({ message: 'Error checking title uniqueness.', type: 'error' });
          throw checkError;
        }
        if (existingUsers && existingUsers.length > 0 && existingUsers[0].id !== vendor.id) {
          setToast({ message: 'Title must be unique.', type: 'error' });
          return;
        }
      }

      const updates: Partial<User> = {
        title: sanitizedTitle,
        fonts: vendor.fonts,
        colors: vendor.colors,
        about: vendor.about,
        hero: vendor.hero,
        footer: vendor.footer,
        offerdisplay: vendor.offerdisplay,
        offerhover: vendor.offerhover,
      };

      if (bannerFile) {
        const formData = new FormData();
        formData.append('file', bannerFile);
        const response = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to upload banner');
        }
        updates.banner = { type: 'image' as const, url: data.url };
      } else if (vendor.banner) {
        updates.banner = vendor.banner;
      }

      await updateUser(updates as Partial<CurrentUser>);
      setVendor((prev) => (prev ? { ...prev, ...updates } : null));
      setToast({ message: 'Design saved successfully.', type: 'success' });
      setIsEditing(false);
      setBannerFile(null);
      setIsChangesMade(false);
      mutateVendor();
      if (sanitizedTitle !== originalTitle) {
        router.push(`/${encodeURIComponent(sanitizedTitle)}`);
      }
    } catch (error) {
      setToast({ message: 'Error saving brand page.', type: 'error' });
    } finally {
      setIsLoadingSave(false);
    }
  }, [vendor, bannerFile, originalTitle, updateUser, mutateVendor, router]);

  const filteredOffers = useMemo(() => {
    if (!searchKeyword) return vendorOffers;
    const lowerQuery = searchKeyword.toLowerCase();
    return vendorOffers.filter((offer: Offer) =>
      (offer.tags ?? []).some((keyword: string) => keyword.toLowerCase().includes(lowerQuery)) ||
      offer.title?.toLowerCase().includes(lowerQuery) ||
      offer.description?.toLowerCase().includes(lowerQuery)
    );
  }, [vendorOffers, searchKeyword]);

  if (!vendor && isLoading) {
    return <ReturnableComponent />;
  }

  if (!vendor) {
    return notFound();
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
      brandname_text: '#4F7942',
      button_text: '#ffffff',
    }),
    ...(vendor.fonts ?? {
      title: 'dirt',
      heading: 'bubbles',
      body: 'manrope',
      action: 'manrope',
    }),
  };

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

  return (
    <div className="min-h-screen w-full flex flex-col max-w-[1600px]" style={{ fontFamily: brandStyles.body, background: brandStyles.body_background, color: brandStyles.body_text }}>
      <ToastNote toast={toast} setToast={setToast} />
      <nav className="px-5 sm:px-20 lg:px-40 py-2 sm:py-3 sticky top-0 z-20 transition-all duration-500 ease-in-out bg-[var(--white)]" style={{ background: brandStyles.topbar_background, color: brandStyles.topbar_text }}>
        <div className="mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-semibold" style={{ fontFamily: brandStyles.title, color: brandStyles.brandname_text }}>{vendor.title}</h1>
            {vendor.title && isVendor && <ShareComponent share={`${process.env.NEXT_PUBLIC_APP_URL}/${encodeURIComponent(normalizedTitle)}`} setToast={setToast} primary={brandStyles.primary} />}
          </div>
          <div className="hidden sm:flex items-center gap-4">
            {isVendor && (
              <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
                {vendor.visits} Visit{vendor.visits !== 1 ? 's' : ''}
              </span>
            )}
            <div className="flex flex-col items-start">
              {!isVendor || (vendor.loyalists?.length ?? 0) >= 100 ? (
                <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
                  {(vendor.loyalists?.length ?? 0)} Loyalist{(vendor.loyalists?.length ?? 0) !== 1 ? 's' : ''}
                </span>
              ) : (
                <>
                  <span className="text-xs" style={{ fontFamily: brandStyles.body, color: brandStyles.body_text }}>
                    {Math.min(vendor.loyalists?.length ?? 0, 100)}/100 to VIP
                  </span>
                  <div className="w-24 h-1 rounded-full mt-1" style={{ background: `${brandStyles.accent}20` }}>
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(((vendor.loyalists?.length ?? 0) / 100) * 100, 100)}%`,
                        background: brandStyles.accent,
                      }}
                    ></div>
                  </div>
                </>
              )}
            </div>
            <span className="text-sm flex items-center gap-1" style={{ fontFamily: brandStyles.body }}>
              {vendor.ispremium ? (
                <>
                  <IoIosPricetag className="text-[var(--accent)]" /> VIP
                </>
              ) : (
                <>
                  <GrStatusGood /> Basic
                </>
              )}
            </span>
            {!isVendor ? (
              <button
                onClick={handlePatronize}
                disabled={isLoadingPatronize}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ color: isEditing ? brandStyles.topbar_text : brandStyles.button_text, background: vendor.loyalists?.includes(currentUserId ?? '') ? '#88888820' : brandStyles.primary, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {vendor.loyalists?.includes(currentUserId ?? '') ? 'Unfollow' : 'Follow'}
                {isLoadingPatronize && '..'}
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                style={{ color: isEditing ? brandStyles.topbar_text : brandStyles.button_text, background: isEditing ? 'transparent' : brandStyles.primary, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px`, border: isEditing ? `1px solid ${brandStyles.accent}` : '0px' }}
              >
                {isEditing ? 'Close' : 'Customize'}
              </button>
            )}
            {isVendor && isEditing && (
              <button
                onClick={handleSave}
                disabled={isLoadingSave || !isChangesMade}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
            <div className="flex gap-5 flex-wrap items-center">
              {isVendor && (
                <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
                  {vendor.visits} Visit{vendor.visits !== 1 ? 's' : ''}
                </span>
              )}
              <div className="flex flex-col items-start">
                {!isVendor || (vendor.loyalists?.length ?? 0) >= 100 ? (
                  <span className="text-sm flex items-center gap-2" style={{ fontFamily: brandStyles.body }}>
                    {(vendor.loyalists?.length ?? 0)} Loyalist{(vendor.loyalists?.length ?? 0) !== 1 ? 's' : ''}
                  </span>
                ) : (
                  <>
                    <span className="text-xs" style={{ fontFamily: brandStyles.body, color: brandStyles.body_text }}>
                      {Math.min(vendor.loyalists?.length ?? 0, 100)}/100 to VIP
                    </span>
                    <div className="w-24 h-1 rounded-full mt-1" style={{ background: `${brandStyles.accent}20` }}>
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(((vendor.loyalists?.length ?? 0) / 100) * 100, 100)}%`,
                          background: brandStyles.accent,
                        }}
                      ></div>
                    </div>
                  </>
                )}
              </div>
              <span className="text-sm flex items-center gap-1" style={{ fontFamily: brandStyles.body }}>
                {vendor.ispremium ? (
                  <>
                    <IoIosPricetag className="text-[var(--accent)]" /> VIP
                  </>
                ) : (
                  <>
                    <GrStatusGood /> Basic
                  </>
                )}
              </span>
            </div>
            {isVendor && isEditing && (
              <button
                onClick={handleSave}
                disabled={isLoadingSave || !isChangesMade}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: brandStyles.primary, color: brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {isLoadingSave ? 'Saving..' : 'Save'}
              </button>
            )}
            {!isVendor ? (
              <button
                onClick={handlePatronize}
                disabled={isLoadingPatronize}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ background: vendor.loyalists?.includes(currentUserId ?? '') ? '#88888820' : brandStyles.primary, color: isEditing ? brandStyles.topbar_text : brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {vendor.loyalists?.includes(currentUserId ?? '') ? 'Unfollow' : 'Follow'}
                {isLoadingPatronize && '..'}
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer"
                style={{ background: isEditing ? 'transparent' : brandStyles.primary, fontFamily: brandStyles.action, border: isEditing ? `1px solid ${brandStyles.accent}` : '0px', color: isEditing ? brandStyles.topbar_text : brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
              >
                {isEditing ? 'Close' : 'Customize'}
              </button>
            )}
          </div>
        )}
      </nav>

      <main onClick={() => setIsMenuOpen(false)} className="flex-1 mx-auto w-full" style={{ background: brandStyles.body_background, color: brandStyles.body_text }}>
        <section style={{ background: brandStyles.hero_background }}>
          {vendor.hero?.layout === 'split' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center md:py-12">
              <div className="space-y-5 order-2 md:order-1 max-sm:px-5 sm:pl-20 lg:pl-40 max-md:flex max-md:flex-col max-md:items-center max-md:pb-5">
                <h2 className="text-4xl font-bold max-md:text-center" style={{ fontFamily: brandStyles.heading, color: brandStyles.primary }}>{vendor.hero.title}</h2>
                <p className="text-lg max-md:text-center max-w-lg" style={{ fontFamily: brandStyles.body }}>{vendor.hero.description}</p>
                <Link
                  href={vendor.hero.actionLink}
                  className="inline-block px-5 py-[6px] text-lg font-medium hover:opacity-80 transition"
                  style={{ background: brandStyles.primary, color: brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero.buttonStyle}px` }}
                >
                  {vendor.hero.actionText}
                </Link>
              </div>
              <div className={`md:h-[500px] h-[300px] order-1 md:order-2 ${vendor.hero.bannerStyle === 'rounded' || vendor.hero.bannerStyle === 'normal' ? 'md:mr-25 max-md:m-5' : ''}`}>
                <Image
                  src={bannerUrl || vendor.banner?.url || '/dummy.webp'}
                  alt={`${vendor.title} banner`}
                  width={800}
                  height={800}
                  className="h-full"
                  priority
                  style={{ objectFit: vendor.hero?.bannerFit as React.CSSProperties['objectFit'], borderRadius: vendor.hero.bannerStyle.includes('rounded') ? '24px' : '0px' }}
                />
              </div>
            </div>
          ) : (
            <div className="relative sm:min-h-[80vh] h-[80vh] flex flex-col items-center justify-center">
              <Image
                className="w-full h-full sm:h-full sm:max-h-[80vh] object-contain"
                src={bannerUrl || vendor.banner?.url || '/dummy.webp'}
                alt={`${vendor.title} banner`}
                width={800}
                height={800}
                priority
                style={{ objectFit: vendor.hero?.bannerFit as React.CSSProperties['objectFit'] }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="text-center p-8 flex flex-col items-center justify-center"
                  style={{
                    background: `${brandStyles.hero_background}cc`,
                    width: vendor.hero?.bannerBlendWidth === 'full' ? '100%' : 'fit-content',
                    height: vendor.hero?.bannerBlendWidth === 'full' ? '100%' : 'fit-content',
                    borderRadius: vendor.hero?.bannerBlendWidth === 'fit' ? `${vendor.hero.buttonStyle}px` : '0px',
                  }}
                >
                  <h2 className="text-4xl font-bold mb-4 max-w-2xl" style={{ fontFamily: brandStyles.heading, color: brandStyles.hero_text }}>{vendor.hero?.title}</h2>
                  <p className="text-lg mb-5 max-w-2xl" style={{ fontFamily: brandStyles.body, color: brandStyles.hero_text }}>{vendor.hero?.description}</p>
                  <Link
                    href={vendor.hero?.actionLink ?? '#'}
                    className="inline-block px-5 py-[6px] text-lg font-medium hover:opacity-80 transition"
                    style={{ background: brandStyles.primary, color: brandStyles.button_text, fontFamily: brandStyles.action, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                  >
                    {vendor.hero?.actionText ?? 'Book Now'}
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        <section id="about" className="py-12 max-w-4xl w-full mx-auto px-5">
          {vendor.about ? (
            formattedText(vendor.about, brandStyles.accent, brandStyles.heading)
          ) : (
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
                <li>Headers: Use # for larger text, ## for 2x larger, ... , ##### for largest, e.g., # Heading (start from extreme left)</li>
              </ul>
              <p className="mt-2">Example: -center-<br /># **Welcome** to our *brand*!<br />- Item 1<br />- Item 2</p>
            </>
          )}
        </section>

        {isVendor && isEditing && (
          <div
            className="h-[600px] max-sm:h-[400px] top-[50%] max-sm:top-[70%] border-2 border-[var(--dark)] transition-all w-full duration-300 ease-in-out left-[50%] fixed rounded-2xl overflow-y-auto max-w-[70%] z-10 flex justify-center max-sm:max-w-full bg-[var(--white)]"
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            <CustomizeCard
              isChangesMade={isChangesMade}
              setIsChangesMade={setIsChangesMade}
              vendor={vendor}
              setVendor={setVendor}
              brandStyles={brandStyles}
              fontFamilies={fontFamilies}
              socialMediaPlatforms={socialMediaPlatforms}
              handleCustomize={handleCustomize}
              handleColorChange={handleColorChange}
              addSocialMedia={addSocialMedia}
              updateSocialMedia={updateSocialMedia}
              removeSocialMedia={removeSocialMedia}
              addBankAccount={addBankAccount}
              updateBankAccount={updateBankAccount}
              removeBankAccount={removeBankAccount}
              handleBannerUpload={handleBannerUpload}
              selectedThemeName={selectedThemeName}
              setSelectedThemeName={setSelectedThemeName}
              defaultTheme={defaultTheme}
              oldVendor={oldVendor}
            />
          </div>
        )}

        <section id="offers" className="py-12 sm:px-20 lg:px-40">
          {!isEditing && !isCreatingOffer && (
            <div className="flex px-5 gap-4 mb-8 w-full mx-auto flex-wrap sticky z-1 top-20">
              <input
                type="text"
                id="search-bar"
                aria-label="Search for offers by keywords"
                placeholder="Search keywords: cheap, peppery, insurance, free, rich, furniture, etc"
                onChange={(e) => debouncedSearch(e.target.value)}
                className="text-xs flex-1 p-3 outline-none max-w-lg"
                style={{ background: brandStyles.body_background, color: brandStyles.body_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px`, border: `1px solid ${vendor.colors?.primary}50` }}
              />
              {isVendor && (
                <button
                  onClick={handleCreateNewOffer}
                  className="px-5 text-sm font-medium hover:opacity-80 transition cursor-pointer"
                  style={{ background: brandStyles.primary, color: brandStyles.button_text, borderRadius: `${vendor.hero?.buttonStyle ?? '0'}px` }}
                >
                  Create
                </button>
              )}
            </div>
          )}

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

          {!isCreatingOffer && (
            <OfferList
              offers={filteredOffers}
              isLoading={isLoading}
              deleteOffer={deleteOffer}
              brandStyles={brandStyles}
              vendor={vendor}
            />
          )}
        </section>
      </main>

      <footer className="py-12 pb-20 px-5 sm:px-20 lg:px-40" style={{ background: brandStyles.topbar_background || '#1a1a1a', color: brandStyles.topbar_text || '#ffffff' }}>
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 mb-5">
          <div className="flex flex-col gap-5">
            <div>
              <h3 className="text-xl font-bold mb-4">Contact</h3>
              <p className="text-sm" style={{ fontFamily: brandStyles.body }}>
                Email: <a href={`mailto:${vendor.footer?.email}`} className="hover:underline">{vendor.footer?.email}</a>
              </p>
              <p className="text-sm" style={{ fontFamily: brandStyles.body }}>
                Phone: <a href={`tel:${vendor.footer?.phone}`} className="hover:underline">{vendor.footer?.phone}</a>
              </p>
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
            <div className="flex items-center gap-2 flex-wrap shadow-lg p-3" style={{ border: `1px solid ${brandStyles.secondary}`, borderRadius: `${vendor.hero?.buttonStyle}px` }}>
              {(vendor.footer?.bankAccounts ?? []).map((account: z.infer<typeof BankAccountSchema>, index: number) => {
                const bankImage = getBankImage(account.bank);
                return (
                  <div key={index} className="flex items-center gap-2 text-sm rounded-xl w-fit" style={{ fontFamily: brandStyles.body }}>
                    {bankImage.includes('/banks/') ? (
                      <Image src={bankImage} alt={account.bank} width={100} height={100} className="w-10 h-10 object-contain" />
                    ) : (
                      <span className="font-semibold">{account.bank}</span>
                    )}
                    <span>
                      - <i style={{ color: brandStyles.topbar_text }}>{account.name}</i> ({account.number})
                    </span>
                  </div>
                );
              })}
              {(vendor.footer?.bankAccounts ?? []).length === 0 && (
                <p className="text-sm" style={{ fontFamily: brandStyles.body }}>No bank accounts added.</p>
              )}
            </div>
          </div>
        </div>
        {isVendor && currentUser?.title && (
          <PremiumUserBtn
            user={vendor}
            brandStyles={{
              accent: brandStyles.accent,
              button_text: brandStyles.body_text,
              action: brandStyles.action,
              buttonStyle: vendor.hero?.buttonStyle,
            }}
          />
        )}
      </footer>
      <Confirm
        isOpen={isConfirm}
        message="Are you sure you want to delete this offer?"
        onCancel={() => {
          setIsConfirm(false);
          setOfferToDelete(null);
        }}
        loading={isLoadingConfirm}
        onContinue={() => deleteOffer(offerToDelete)}
      />
      {isVendor && <NotificationIcon userId={currentUser?.id ?? null} />}
    </div>
  );
}