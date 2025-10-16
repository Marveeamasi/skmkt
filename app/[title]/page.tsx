"use client";
import axios from "axios";
import AnalyticsCard from "@/components/AnalyticsCard";
import { useState, useEffect, ReactNode, useRef } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import {
  User,
  Offer,
  Media,
  SocialMedia,
  HeroSection,
  Footer,
  Toast,
  NetworkInformation,
  NavigatorNetwork,
  getBankImage,
  BankAccountSchema,
  BankAccount,
  themes,
} from "@/types/index";
import { IoMenu } from "react-icons/io5";
import moment from "moment";
import Image from "next/image";
import Link from "next/link";
import { GrStatusGood } from "react-icons/gr";
import {
  FaInstagram,
  FaFacebook,
  FaLinkedin,
  FaTiktok,
  FaWhatsapp,
  FaSnapchat,
  FaYoutube,
  FaTwitter,
} from "react-icons/fa";
import { formattedText } from "@/utils/formattedText";
import CustomizeCard from "@/components/CustomizeCard";
import OffersEditCard from "@/components/OffersEditCard";
import { useSupabaseQuery } from "@/hooks/useSupabaseQuery";
import { supabase } from "@/lib/supabase";
import { CurrentUser, useUser } from "@/context/UserContext";
import Confirm from "@/components/Confirm";
import ToastNote from "@/components/ToastNote";
import { useDebounce } from "@/utils/useDebounce";
import ReturnableComponent from "@/components/ReturnableComponent";
import z from "zod";
import { processVideo } from "@/utils/videoUtils";
import { OfferList } from "@/components/OfferList";
import { IoIosPricetag } from "react-icons/io";
import PremiumUserBtn from "@/components/PremiumUserBtn";
import { rateLimitThis } from "@/utils/rateLimitThis";
import { NotificationIcon } from "@/components/NotificationIcon";
import { ShareComponent } from "@/components/ShareComponent";
import { checkAndUpdateCategory } from "@/utils/catCheck";
import { logError } from "@/utils/logError";

const getOnlineUsers = async (): Promise<Set<string>> => {
  return new Promise((resolve, reject) => {
    const channel = supabase.channel("presence-channel");
    let resolved = false;

    // Set a timeout to avoid hanging forever
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        channel.unsubscribe();
        resolve(new Set()); // Return empty set on timeout
      }
    }, 5000);

    channel
      .on("presence", { event: "sync" }, () => {
        if (!resolved) {
          try {
            const state = channel.presenceState();
            const onlineUsers = new Set(Object.keys(state));
            resolved = true;
            clearTimeout(timeout);
            channel.unsubscribe();
            resolve(onlineUsers);
          } catch (error) {
            if (!resolved) {
              resolved = true;
              clearTimeout(timeout);
              channel.unsubscribe();
              reject(error);
            }
          }
        }
      })
      .subscribe((status, err) => {
        if (status !== "SUBSCRIBED" && !resolved) {
          resolved = true;
          clearTimeout(timeout);
          channel.unsubscribe();
          reject(err || new Error("Subscription failed"));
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
  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const debouncedSearch = useDebounce(setSearchKeyword, 300);
  const [bannerUrl, setBannerUrl] = useState<string>("");
  const [isCreatingOffer, setIsCreatingOffer] = useState<boolean>(false);
  const [newOffer, setNewOffer] = useState<Partial<Offer> | null>(null);
  const [mediaPreviews, setMediaPreviews] = useState<{ [key: number]: string }>(
    {}
  );
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [selectedThemeName, setSelectedThemeName] = useState("Default");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [originalTitle, setOriginalTitle] = useState<string | null>(null);
  const [isLoadingPatronize, setIsLoadingPatronize] = useState<boolean>(false);
  const [isLoadingSave, setIsLoadingSave] = useState<boolean>(false);
  const [isLoadingConfirm, setIsLoadingConfirm] = useState<boolean>(false);
  const [isLoadingOfferSave, setIsLoadingOfferSave] = useState<boolean>(false);
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState<boolean>(false);
  const [defaultTheme, setDefaultTheme] = useState({
    name: "Default",
    colors: themes[0].colors, // Fallback to static Default theme colors
    fonts: themes[0].fonts, // Fallback to static Default theme fonts
    hero: themes[0].hero, // Fallback to static Default theme hero
  });
  const [oldVendor, setOldVendor] = useState<User | null>(null);
  const [isChangesMade, setIsChangesMade] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [userLoaded, setUserLoaded] = useState<boolean>(false);
  const prevNetworkStatus = useRef<"online" | "offline">(
    navigator.onLine ? "online" : "offline"
  );
  const [isProcessingVideo, setIsProcessingVideo] = useState<{
    index: number;
    value: boolean;
  }>({ index: -1, value: false });
  const socialMediaPlatforms = [
    "Instagram",
    "Facebook",
    "LinkedIn",
    "TikTok",
    "WhatsApp",
    "Snapchat",
    "YouTube",
    "Twitter",
  ];
  const fontFamilies = [
    "bungee",
    "caveat",
    "comfortaa",
    "comic",
    "edu",
    "inter",
    "lexend",
    "londrina",
    "luckiest",
    "manrope",
    "manufacturing",
    "montserrat",
    "newsreader",
    "opensans",
    "oswald",
    "outfit",
    "oxygen",
    "pacifico",
    "permanent",
    "poppins",
    "quicksand",
    "roboto",
    "bubbles",
    "dirt",
    "doodle",
    "share",
    "source",
    "square",
    "twinkle",
    "urbanist",
    "work",
    "zilla",
    "merriweather",
    "playfair",
    "lobster",
  ];
  const visitCounted = useRef(false);

  const normalizedTitle =
    typeof title === "string"
      ? decodeURIComponent(title)
      : Array.isArray(title)
      ? decodeURIComponent(title[0])
      : "";
  const isNewBrand = normalizedTitle === "new";

  const vendorQueryKey = `vendor_by_title_${normalizedTitle}`;

  const {
    data: fetchedVendor,
    error: vendorQueryError,
    mutate: mutateVendor,
  } = useSupabaseQuery<User>(
    vendorQueryKey,
    async () => {
      const query = supabase
        .from("users")
        .select("*")
        .eq("title", normalizedTitle);
      const { data, error } = await query.single();
      if (error) throw error;
      return data;
    },
    {
      enabled: !!normalizedTitle && !isNewBrand && isOnline,
      subscription: {
        table: "users",
        event: "UPDATE",
        filter: `title=eq.${normalizedTitle}`,
      },
      dedupingInterval: 30000,
    }
  );

  useEffect(() => {
    if (
      !vendor ||
      visitCounted.current ||
      isLoading ||
      !userLoaded ||
      !isOnline
    )
      return;

    if (currentUserId !== vendor.id) {
      visitCounted.current = true;

      const updateVisits = async () => {
        try {
          // Get visitor IP and location using IP Geolocation API
          const response = await axios.get(
            "https://api.ipgeolocation.io/ipgeo",
            {
              params: {
                apiKey: process.env.NEXT_PUBLIC_IPGEOLOCATION_API_KEY, // Add your API key to .env
              },
            }
          );
          const geoData = response.data;

          // Fetch current visits for total count
          const { data: currentVendor, error: fetchError } = await supabase
            .from("users")
            .select("visits")
            .eq("id", vendor.id)
            .single();

          if (fetchError) {
            console.error("Error fetching visits:", fetchError);
            setToast({
              message: "Error occurred, check your internet connection.",
              type: "error",
            });
            return;
          }

          // Check if this IP has visited before
          const { data: existingVisits, error: visitsError } = await supabase
            .from("visits_analytics")
            .select("id")
            .eq("vendor_id", vendor.id)
            .eq("visitor_ip", geoData.ip);

          if (visitsError) {
            console.error("Error checking existing visits:", visitsError);
            setToast({ message: "Error tracking visit.", type: "error" });
            return;
          }

          const isUnique = !existingVisits || existingVisits.length === 0;
          const newVisits = (currentVendor.visits || 0) + 1;

          // Insert visit into visits_analytics
          const visitData = {
            vendor_id: vendor.id,
            visitor_ip: geoData.ip,
            country: geoData.country_name,
            city: geoData.city,
            region: geoData.state_prov,
            latitude: parseFloat(geoData.latitude) || null,
            longitude: parseFloat(geoData.longitude) || null,
            visitor_email: currentUser?.email || null,
            visitor_title: currentUser?.title || null,
            is_unique: isUnique,
          };

          const { error: insertError } = await supabase
            .from("visits_analytics")
            .insert(visitData);

          if (insertError) {
            console.error("Error inserting visit analytics:", insertError);
            setToast({ message: "Error tracking visit.", type: "error" });
            return;
          }

          // Update visits count in users table
          const { error: updateError } = await supabase
            .from("users")
            .update({ visits: newVisits })
            .eq("id", vendor.id);

          if (updateError) {
            console.error("Error updating visits:", updateError);
            setToast({
              message: "Error occurred, check your internet connection.",
              type: "error",
            });
            return;
          }

          // Update local vendor state
          setVendor((prev) => (prev ? { ...prev, visits: newVisits } : null));
          mutateVendor();

          // Update loyalists_info if the visitor is a loyalist
          if (currentUserId && vendor.loyalists?.includes(currentUserId)) {
            const { error: loyalistError } = await supabase
              .from("loyalists_info")
              .upsert({
                vendor_id: vendor.id,
                loyalist_id: currentUserId,
                loyalist_title: currentUser?.title || null,
                loyalist_email: currentUser?.email || null,
                loyalist_banner: currentUser?.banner || null,
                updated_at: new Date().toISOString(),
              });

            if (loyalistError) {
              console.error("Error updating loyalist info:", loyalistError);
            }
          }
        } catch (error) {
          console.error("Unexpected error tracking visit:", error);
          setToast({
            message: "Unexpected error tracking visit.",
            type: "error",
          });
        }
      };

      updateVisits();
    }
  }, [
    vendor,
    currentUserId,
    isOnline,
    isLoading,
    userLoaded,
    mutateVendor,
    setToast,
    currentUser,
  ]);

  // ADDED: New useEffect to detect when currentUser has fully loaded (settled state, whether null or object) to improve UX and prevent premature redirects on slow networks
  useEffect(() => {
    // Assume currentUser starts as undefined during loading; once it changes to null or an object, it's loaded
    if (currentUser !== undefined) {
      setUserLoaded(true);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!userLoaded || !isOnline) return; // Wait for user to load and ensure online
    if (isNewBrand) {
      if (!currentUserId) {
        // Redirect to login if not logged in
        router.push(`/login?redirect=${encodeURIComponent("/new")}`);
      } else if (currentUser?.title) {
        // Redirect to user's existing title if they have one
        router.replace(`/${encodeURIComponent(currentUser.title)}`);
        setToast({
          message: "You already have a brand page. Redirecting to your page.",
          type: "info",
        });
      }
    }
  }, [
    isNewBrand,
    userLoaded,
    currentUserId,
    currentUser?.title,
    router,
    isOnline,
    setToast,
  ]);

  useEffect(() => {
    if (fetchedVendor) {
      if (isNewBrand && fetchedVendor.title) {
        router.replace(`/${fetchedVendor.title.replace(/\s/g, "%20")}`);
        setToast({
          message: "Congrats on starting up your own brand page",
          type: "success",
        });
        return;
      }
      const vendorToSet =
        isNewBrand && !fetchedVendor.title
          ? {
              ...fetchedVendor,
              title: "My Brand",
              banner: { type: "image" as const, url: "/dummy.webp" },
              colors: {
                primary: "#4F7942",
                accent: "#ffae00",
                secondary: "#ededed",
                topbar_background: "#f0fff7",
                topbar_text: "#1a1a1a",
                body_background: "#ffffff",
                body_text: "#333333",
                hero_background: "#f0fff7",
                hero_text: "#000000",
                brandname_text: "#4F7942",
                button_text: "#ffffff",
              },
              fonts: {
                title: "caveat",
                heading: "caveat",
                body: "manrope",
                action: "manrope",
              },
              about: ` -center-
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
                layout: "split",
                title: "Welcome to Your Brand",
                description:
                  "Discover our services and book your appointment today!",
                actionText: "Book Now",
                actionLink: "#offers",
                buttonStyle: "0",
                bannerBlendWidth: "full",
                bannerStyle: "normal full",
                bannerFit: "cover",
              },
              footer: {
                email: fetchedVendor.email,
                phone: "+234-000-000-0000",
                socialMedia: [],
                bankAccounts: [],
              },
              offerdisplay: "grid",
              offerhover: "none",
              sub: "weekly",
              subbed: false,
              visits: 0,
              sub_type: "gifted",
              sub_expiry: "",
              payment_status: "pending",
              payment_ref: "",
            }
          : fetchedVendor;
      setVendor(vendorToSet);
      setOldVendor(vendorToSet);
      setDefaultTheme({
        name: "Default",
        colors: vendorToSet?.colors ?? themes[0].colors,
        fonts: vendorToSet?.fonts ?? themes[0].fonts,
        hero: vendorToSet?.hero ?? themes[0].hero,
      });
      setIsVendor(currentUserId ? fetchedVendor.id === currentUserId : false); // Check isVendor safely
      setOriginalTitle(fetchedVendor.title);
    } // ADDED: 404 handling - if no vendor found for existing title (not new brand), trigger Next.js notFound() for proper 404 page
    else if (!isNewBrand && fetchedVendor === null && userLoaded) {
      notFound();
    } else {
      const vendorToSet = isNewBrand
        ? {
            id: currentUserId || "",
            title: "My Brand",
            email: currentUser?.email || "",
            createdat: new Date().toISOString(),
            banner: { type: "image" as const, url: "/dummy.webp" },
            colors: {
              primary: "#4F7942",
              accent: "#ffae00",
              secondary: "#ededed",
              topbar_background: "#f0fff7",
              topbar_text: "#1a1a1a",
              body_background: "#ffffff",
              body_text: "#333333",
              hero_background: "#f0fff7",
              hero_text: "#000000",
              brandname_text: "#4F7942",
              button_text: "#ffffff",
            },
            fonts: {
              title: "caveat",
              heading: "caveat",
              body: "manrope",
              action: "manrope",
            },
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
##### Thank you for trusting **us** — where style meets comfort.`,
            otp: null,
            loyalists: [],
            offers: [],
            ispremium: false,
            hero: {
              layout: "split",
              title: "Welcome to Your Brand",
              description:
                "Discover our services and book your appointment today!",
              actionText: "Book Now",
              actionLink: "#offers",
              buttonStyle: "0",
              bannerBlendWidth: "full",
              bannerStyle: "normal full",
              bannerFit: "cover",
            },
            footer: {
              email: currentUser?.email || "",
              phone: "+234-000-000-0000",
              socialMedia: [],
              bankAccounts: [],
            },
            country: currentUser?.country || "Nigeria",
            updatedat: new Date().toDateString(),
            offerdisplay: "grid",
            offerhover: "none",
            sub: "weekly",
            subbed: false,
            visits: 0,
            sub_type: "gifted",
            sub_expiry: "",
            payment_status: "pending",
            payment_ref: "",
          }
        : null;
      setVendor(vendorToSet);
      setOldVendor(vendorToSet);
      setDefaultTheme({
        name: "Default",
        colors: vendorToSet?.colors ?? themes[0].colors,
        fonts: vendorToSet?.fonts ?? themes[0].fonts,
        hero: vendorToSet?.hero ?? themes[0].hero,
      });
      setIsVendor(true);
    }
  }, [
    fetchedVendor,
    isNewBrand,
    router,
    userLoaded,
    currentUserId,
    currentUser?.country,
    currentUser?.email,
  ]);

  const { data: fetchedOffers, mutate: mutateOffers } = useSupabaseQuery<
    Offer[]
  >(
    vendor ? `offers_for_${vendor.id}` : "",
    async () => {
      const { data, error } = await supabase
        .from("offers")
        .select("*")
        .eq("vendorid", vendor!.id)
        .limit(100); // Fetch up to 100 offers
      if (error) throw error;
      localStorage.setItem(
        `offers_cache_${vendor!.id}`,
        JSON.stringify(data || [])
      );
      return data || [];
    },
    {
      enabled: !!vendor?.id && isOnline,
      subscription: {
        table: "offers",
        event: "*",
        filter: `vendorid=eq.${vendor?.id}`,
      },
      dedupingInterval: 30000,
    }
  );

  useEffect(() => {
    if (fetchedOffers) {
      setVendorOffers(fetchedOffers);
    }
  }, [fetchedOffers]);

  // UPDATED: Improved error handling for vendor query - now integrates with 404 logic and reduces toast spam on bad  network by checking userLoaded
  useEffect(() => {
    if (vendorQueryError) {
      setError(vendorQueryError.message);
      try {
        const cachedOffers = localStorage.getItem(`offers_cache_${vendor?.id}`);
        if (cachedOffers) {
          setVendorOffers(JSON.parse(cachedOffers));
        }
        if (!isOnline && userLoaded) {
          // UPDATED: Added userLoaded to prevent toast on initial load
          setToast({
            message:
              "You are offline, check internet connection to get real time update.",
            type: "info",
          });
        }
      } catch (e) {
        console.error("Failed to parse cached data:", e);
        if (userLoaded) {
          // UPDATED: Added userLoaded to prevent toast on initial load
          setToast({
            message: "Error occurred, please check internet connection.",
            type: "error",
          });
        }
      }
    }
    setIsLoading(false);
  }, [vendorQueryError, isOnline, vendor?.id, currentUserId, userLoaded]);

  const handlePatronize = async (): Promise<void> => {
    if (!vendor) return;
    if (!currentUserId) {
      router.push(`/login?${encodeURIComponent(normalizedTitle)}`);
      return;
    }
    const isPatron = vendor.loyalists?.includes(currentUserId) ?? false;
    const updatedLoyalists = isPatron
      ? vendor.loyalists?.filter(
          (id: string): boolean => id !== currentUserId
        ) ?? []
      : [...(vendor.loyalists ?? []), currentUserId];
    const prevLoyalists = vendor.loyalists;
    setVendor((prev: User | null) =>
      prev ? { ...prev, loyalists: updatedLoyalists } : null
    );
    setIsLoadingPatronize(true);

    const updates: Partial<User> = { loyalists: updatedLoyalists };
    if (!isPatron && updatedLoyalists.length >= 100) {
      updates.ispremium = true;
      updates.subbed = false;
    }

    const { error } = await supabase
      .from("users")
      .update(updates)
      .eq("id", vendor.id);
    if (error) {
      setIsLoadingPatronize(false);
      setVendor((prev: User | null) =>
        prev ? { ...prev, loyalists: prevLoyalists } : null
      );
      setToast({
        message: "Following failed, please try again",
        type: "error",
      });
      console.error(error);
    } else {
      // Update loyalists_info table
      if (!isPatron) {
        const { error: loyalistError } = await supabase
          .from("loyalists_info")
          .upsert({
            vendor_id: vendor.id,
            loyalist_id: currentUserId,
            loyalist_title: currentUser?.title || null,
            loyalist_banner: currentUser?.banner || null,
            updated_at: new Date().toISOString(),
          });
        if (loyalistError) {
          console.error("Error updating loyalist info:", loyalistError);
        }
      } else {
        const { error: deleteError } = await supabase
          .from("loyalists_info")
          .delete()
          .eq("vendor_id", vendor.id)
          .eq("loyalist_id", currentUserId);
        if (deleteError) {
          console.error("Error removing loyalist info:", deleteError);
        }
      }

      setIsLoadingPatronize(false);
      setToast({
        message: `You are ${
          isPatron ? "no longer" : "now"
        } a loyalist of ${normalizedTitle}`,
        type: "success",
      });
      if (!isPatron && updatedLoyalists.length >= 100) {
        setVendor((prev: User | null) =>
          prev ? { ...prev, ispremium: true, subbed: false } : null
        );
      }
      mutateVendor();
    }
  };

  // Handle customization
  const handleCustomize = (
    field: string,
    value: string | Media | SocialMedia[] | HeroSection | Footer
  ): void => {
    setIsChangesMade(true);
    if (!vendor) return;
    if (field === "title") {
      const sanitizedTitle = value;
      if (
        sanitizedTitle === "new" ||
        sanitizedTitle === "New" ||
        sanitizedTitle === "NEW"
      ) {
        setToast({ message: `Title cannot be ${value}.`, type: "error" });
        return;
      }
      setVendor((prev: User | null) =>
        prev ? { ...prev, title: value as string } : null
      );
    } else if (field === "about") {
      setVendor((prev: User | null) =>
        prev ? { ...prev, about: value as string } : null
      );
    } else if (field === "offerdisplay") {
      setVendor((prev: User | null) =>
        prev ? { ...prev, offerdisplay: value as string } : null
      );
    } else if (field === "offerhover") {
      setVendor((prev: User | null) =>
        prev ? { ...prev, offerhover: value as string } : null
      );
    } else if (field === "banner") {
      setVendor((prev: User | null) =>
        prev ? { ...prev, banner: value as Media } : null
      );
    } else if (field.startsWith("color")) {
      const colorKey = field.split("-")[1] as keyof User["colors"];
      setVendor((prev: User | null) =>
        prev && prev.colors
          ? { ...prev, colors: { ...prev.colors, [colorKey]: value } }
          : null
      );
    } else if (field.startsWith("font")) {
      const fontKey = field.split("-")[1] as keyof User["fonts"];
      setVendor((prev: User | null) =>
        prev && prev.fonts
          ? { ...prev, fonts: { ...prev.fonts, [fontKey]: value } }
          : null
      );
    } else if (field === "hero") {
      setVendor((prev: User | null) =>
        prev ? { ...prev, hero: value as HeroSection } : null
      );
    } else if (field === "footer") {
      setVendor((prev: User | null) =>
        prev ? { ...prev, footer: value as Footer } : null
      );
    }
  };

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
      if (currentStatus !== prevNetworkStatus.current && userLoaded) {
        if (currentStatus === "offline") {
          setToast({
            message:
              "You are currently offline, please check your internet connection.",
            type: "info",
          });
        } else if (currentStatus === "online") {
          setToast({ message: "You are back online!", type: "info" });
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
  }, [setToast, userLoaded]);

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
          socialMedia: [
            ...(prev.footer.socialMedia ?? []),
            { platform: socialMediaPlatforms[0], url: "" },
          ],
        },
      };
    });
  };

  // Handle updating social media
  const updateSocialMedia = (
    index: number,
    field: keyof SocialMedia,
    value: string
  ) => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      const newSocialMedia = [...(prev.footer.socialMedia ?? [])];
      newSocialMedia[index] = { ...newSocialMedia[index], [field]: value };
      return {
        ...prev,
        footer: { ...prev.footer, socialMedia: newSocialMedia },
      };
    });
  };

  // Handle removing social media
  const removeSocialMedia = (index: number) => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      const newSocialMedia = (prev.footer.socialMedia ?? []).filter(
        (_, i) => i !== index
      );
      return {
        ...prev,
        footer: { ...prev.footer, socialMedia: newSocialMedia },
      };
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
          bankAccounts: [
            ...(prev.footer.bankAccounts ?? []),
            { name: "", number: 0, bank: "" },
          ],
        },
      };
    });
  };

  // Handle updating bank account
  const updateBankAccount = (
    index: number,
    field: keyof BankAccount,
    value: string | number
  ) => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      const newBankAccounts = [...(prev.footer.bankAccounts ?? [])];
      newBankAccounts[index] = { ...newBankAccounts[index], [field]: value };
      return {
        ...prev,
        footer: { ...prev.footer, bankAccounts: newBankAccounts },
      };
    });
  };

  // Handle removing bank account
  const removeBankAccount = (index: number) => {
    setVendor((prev: User | null) => {
      if (!prev || !prev.footer) return prev;
      const newBankAccounts = (prev.footer.bankAccounts ?? []).filter(
        (_, i) => i !== index
      );
      return {
        ...prev,
        footer: { ...prev.footer, bankAccounts: newBankAccounts },
      };
    });
  };

  // Handle creating a new offer
  const handleCreateNewOffer = () => {
    const newOfferId = `offer${Date.now()}`;
    const defaultOffer: Partial<Offer> = {
      id: newOfferId,
      title: "New Offer",
      description: "New offer description",
      category: null, // Default to first enum value
      price: 0,
      priceunit: "per unit",
      currency: "NGN",
      location: "",
      vendorid: currentUserId,
      media: [
        { type: "image" as const, url: "/dummy.webp" },
        { type: "image" as const, url: "/dummy.webp" },
        { type: "image" as const, url: "/dummy.webp" },
        { type: "image" as const, url: "/dummy.webp" },
      ],
      tags: [],
      approvals: [],
      commentlength: 0,
      createdat: new Date().toISOString(),
      updatedat: new Date().toISOString(),
      is_service: null,
    };
    setNewOffer(defaultOffer);
    setIsCreatingOffer(true);
  };

  // Modified: Renamed createNotificationsForLoyalists to createNotifications and expanded it to handle loyalists, matched users, and matched needs for premium users
  const createNotifications = async (
    itemId: string,
    itemTitle: string,
    itemType: "offer" | "need",
    action: "created" | "updated",
    offerCategory: string,
    offerTags: string[],
    offerLocation: string
  ) => {
    try {
      // Fetch the current user's data to check ispremium and subbed status
      const { data: userData, error: userError } = await supabase
        .from("users")
        .select("loyalists, ispremium")
        .eq("id", vendor?.id)
        .single();
      if (userError) throw userError;

      const loyalists = userData?.loyalists || [];
      let targetUsers: string[] = [...loyalists];

      // FIXED: Query users table with interactions column (JSONB column, not a separate table)
      if (userData?.ispremium) {
        // Match users where interactions->recentCategory equals offerCategory
        const { data: matchedUsersByCategory, error: categoryError } =
          await supabase
            .from("users")
            .select("id")
            .eq("interactions->recentCategory", offerCategory)
            .neq("id", vendor?.id); // Exclude current vendor

        if (categoryError) {
          console.error("Error fetching users by category:", categoryError);
        }

        // Match users where interactions->recentTags overlaps with offerTags
        const { data: matchedUsersByTags, error: tagsError } = await supabase
          .from("users")
          .select("id, interactions")
          .neq("id", vendor?.id);

        if (tagsError) {
          console.error("Error fetching users by tags:", tagsError);
        }

        // Filter users with overlapping tags in memory
        const usersWithMatchingTags =
          matchedUsersByTags
            ?.filter((user) => {
              const recentTags = user.interactions?.recentTags || [];
              return offerTags.some((tag) => recentTags.includes(tag));
            })
            .map((user) => user.id) || [];

        // Fetch needs - filter by tags and location in memory
        const { data: matchedNeeds, error: needsError } = await supabase
          .from("needs")
          .select("customerid, tags, location")
          .eq("category", offerCategory)
          .neq("customerid", vendor?.id);

        if (needsError) {
          console.error("Error fetching needs:", needsError);
        }

        const matchedNeedCustomerIds =
          matchedNeeds
            ?.filter((need) => {
              const tagsMatch =
                need.tags?.some((tag: string) => offerTags.includes(tag)) ||
                false;
              const locationMatch =
                need.location
                  ?.toLowerCase()
                  .includes(offerLocation.toLowerCase()) || false;
              return tagsMatch && locationMatch;
            })
            .map((need) => need.customerid) || [];

        // Combine unique user IDs
        const matchedUsersByCategory_ids =
          matchedUsersByCategory?.map((u) => u.id) || [];
        targetUsers = [
          ...new Set([
            ...targetUsers,
            ...matchedUsersByCategory_ids,
            ...usersWithMatchingTags,
            ...matchedNeedCustomerIds,
          ]),
        ].filter((id) => id !== vendor?.id);
      }

      // FIXED: Query users table with interactions column (JSONB column, not a separate table)
      if (userData?.ispremium) {
        // Match users where interactions->recentCategory equals offerCategory
        const { data: matchedUsersByCategory, error: categoryError } =
          await supabase
            .from("users")
            .select("id")
            .eq("interactions->recentCategory", offerCategory)
            .neq("id", vendor?.id); // Exclude current vendor

        if (categoryError) {
          console.error("Error fetching users by category:", categoryError);
        }

        // Match users where interactions->recentTags overlaps with offerTags
        const { data: matchedUsersByTags, error: tagsError } = await supabase
          .from("users")
          .select("id, interactions")
          .neq("id", vendor?.id);

        if (tagsError) {
          console.error("Error fetching users by tags:", tagsError);
        }

        // Filter users with overlapping tags in memory
        const usersWithMatchingTags =
          matchedUsersByTags
            ?.filter((user) => {
              const recentTags = user.interactions?.recentTags || [];
              return offerTags.some((tag) => recentTags.includes(tag));
            })
            .map((user) => user.id) || [];

        // Fetch needs - filter by tags and location in memory
        const { data: matchedNeeds, error: needsError } = await supabase
          .from("needs")
          .select("customerid, tags, location")
          .eq("category", offerCategory)
          .neq("customerid", vendor?.id);

        if (needsError) {
          console.error("Error fetching needs:", needsError);
        }

        const matchedNeedCustomerIds =
          matchedNeeds
            ?.filter((need) => {
              const tagsMatch =
                need.tags?.some((tag: string) => offerTags.includes(tag)) ||
                false;
              const locationMatch =
                need.location
                  ?.toLowerCase()
                  .includes(offerLocation.toLowerCase()) || false;
              return tagsMatch && locationMatch;
            })
            .map((need) => need.customerid) || [];

        // Combine unique user IDs
        const matchedUsersByCategory_ids =
          matchedUsersByCategory?.map((u) => u.id) || [];
        targetUsers = [
          ...new Set([
            ...targetUsers,
            ...matchedUsersByCategory_ids,
            ...usersWithMatchingTags,
            ...matchedNeedCustomerIds,
          ]),
        ].filter((id) => id !== vendor?.id);
      }

      if (targetUsers.length === 0) return; // No users to notify

      // Create notifications for all target users
      const notifications = targetUsers.map((userId: string) => ({
        userid: userId,
        type: "others",
        itemid: itemId,
        senderid: vendor?.id,
        message: `${
          itemType === "offer" ? "Offer" : "Need"
        } ${action}: ${itemTitle}`,
        isread: false,
        createdat: new Date().toISOString(),
        itemtype: itemType,
      }));

      const { error: notificationError } = await supabase
        .from("notifications")
        .insert(notifications);
      if (notificationError) throw notificationError;

      let onlineUsers: Set<string>;
      try {
        onlineUsers = await getOnlineUsers();
      } catch (error) {
        console.error("Error fetching presence:", error);
        onlineUsers = new Set(); // Fallback: assume all offline or handle as needed
      }

      // Send email notifications to offline users only
      const emailPromises = targetUsers
        .filter((userId) => !onlineUsers.has(userId))
        .map(async (userId) => {
          try {
            const { data: recipientData, error: recipientError } =
              await supabase
                .from("users")
                .select("email")
                .eq("id", userId)
                .single();

            if (recipientError) {
              console.error(
                `Error fetching email for user ${userId}:`,
                recipientError
              );
              return;
            }

            const emailText = `An offer you might be interested in, "${itemTitle}", has been ${action} by ${
              vendor?.title || "Someone"
            }. View it at ${process.env.NEXT_PUBLIC_APP_URL}/offer/${itemId}.`;
            const emailHtml = `
            <div style="font-family: Arial, sans-serif; padding: 20px;">
              <h1>Offer ${
                action.charAt(0).toUpperCase() + action.slice(1)
              } Notification</h1>
              <p>An offer you might be interested in, "<strong>${itemTitle}</strong>", has been ${action} by <strong>${
              vendor?.title || "Someone"
            }</strong>.</p>
              <p>
                <a href="${
                  process.env.NEXT_PUBLIC_APP_URL
                }/offer/${itemId}" style="display: inline-block; padding: 10px 20px; background-color: #4F7942; color: #ffffff; text-decoration: none; border-radius: 5px;">
                  View Offer
                </a>
              </p>
              <p>Best regards,<br>SkwerMkt Team</p>
            </div>
          `;

            await fetch("/api/send-email", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                to: recipientData.email,
                subject: `Offer ${
                  action.charAt(0).toUpperCase() + action.slice(1)
                }: ${itemTitle}`,
                text: emailText,
                html: emailHtml,
              }),
            });
          } catch (emailError) {
            console.error(
              `Error sending email for user ${userId}:`,
              emailError
            );
          }
        });

      await Promise.allSettled(emailPromises);

      console.log("Notifications created for target users");
    } catch (error) {
      console.error("Error creating notifications:", error);
      setToast({ message: "Error creating notifications.", type: "error" });
    }
  };

  // Save new offer
  const saveNewOffer = async () => {
    rateLimitThis(1, 5000, `Saving new offer`);
    if (!newOffer || !vendor) return;

    if (
      !newOffer.title ||
      newOffer.title === "New Offer" ||
      !newOffer.description ||
      newOffer.description === "New offer description" ||
      newOffer.price === 0 ||
      !newOffer.location ||
      newOffer.location === "" ||
      newOffer.media?.some((m) => !m.url || m.url === "/dummy.webp")
    ) {
      setIsLoadingOfferSave(false);
      setToast({
        message:
          "Please fill in all required fields (title, description, price, location, and valid media URLs) with non-default values.",
        type: "error",
      });
      return;
    }

    setIsLoadingOfferSave(true);

    const categoryUpdated = await checkAndUpdateCategory(
      newOffer.category ?? "",
      newOffer?.is_service ?? false
    );
    if (!categoryUpdated) {
      setIsLoadingOfferSave(false);
      setToast({
        message:
          "Failed to update category. Please try a different category or check your connection.",
        type: "error",
      });
      logError("Category update failed", {
        context: "saveNewOffer",
        category: newOffer.category,
      });
      return;
    }

    const videoCount =
      newOffer.media?.filter((m) => m.type === "video").length ?? 0;
    if (videoCount > 1) {
      setIsLoadingOfferSave(false);
      setToast({ message: "Maximum of 1 videos allowed.", type: "error" });
      return;
    }

    const uploadedMedia = await Promise.all(
      newOffer.media?.map(async (m, i) => {
        if (mediaFiles[i]) {
          const formData = new FormData();
          formData.append("file", mediaFiles[i]);
          try {
            const response = await fetch("/api/upload", {
              method: "POST",
              body: formData,
            });
            const data = await response.json();
            if (!response.ok) {
              throw new Error(data.error || "Failed to upload media");
            }
            return { type: m.type as "image" | "video", url: data.url };
          } catch (error) {
            console.error("Media upload error:", error);
            setToast({
              message: `Failed to upload media: ${(error as Error).message}`,
              type: "error",
            });
            throw error; // Stop execution if upload fails
          }
        }
        return { ...m, type: m.type as "image" | "video" };
      }) ?? []
    );

    const maxMedia = vendor.ispremium ? 10 : 5;
    if (uploadedMedia.length < 3 || uploadedMedia.length > maxMedia) {
      setIsLoadingOfferSave(false);
      setToast({
        message: `Please add between 3 and ${maxMedia} media items.`,
        type: "error",
      });
      return;
    }

    const offerToInsert: Omit<
      Offer,
      "id" | "createdat" | "updatedat" | "old_price"
    > = {
      vendorid: vendor.id,
      title: newOffer.title ?? "My offer",
      description: newOffer.description ?? "",
      category: newOffer.category ?? null,
      price: newOffer.price ?? 0,
      priceunit: newOffer.priceunit ?? "per unit",
      currency: newOffer.currency ?? "NGN",
      location: newOffer.location ?? "",
      media: uploadedMedia,
      approvals: newOffer.approvals ?? [],
      disapprovals: newOffer.disapprovals ?? [],
      commentlength: newOffer.commentlength ?? 0,
      tags: newOffer.tags ?? [],
      is_premium: newOffer.is_premium ?? false,
      premium_features: newOffer.premium_features ?? [],
      premium_payment_ref: newOffer.premium_payment_ref ?? "",
      is_service: newOffer.is_service ?? false,
    };

    const { data: insertedOffer, error: insertError } = await supabase
      .from("offers")
      .insert(offerToInsert)
      .select()
      .single();
    if (insertError) {
      console.error(insertError);
      setIsLoadingOfferSave(false);
      setToast({
        message: "Error occurred while saving offer, try again",
        type: "error",
      });
      return;
    }

    const newOfferId = insertedOffer.id;
    const updatedVendorOffers = [...(vendor.offers ?? []), newOfferId];
    const { error: updateError } = await supabase
      .from("users")
      .update({ offers: updatedVendorOffers })
      .eq("id", vendor.id);
    if (updateError) {
      console.error(updateError);
      setIsLoadingOfferSave(false);
      setToast({
        message: "Error occurred while saving offer, try again",
        type: "error",
      });
      return;
    }
    // Modified: Replaced createNotificationsForLoyalists with createNotifications, passing offer category, tags, and location
    await createNotifications(
      insertedOffer.id,
      insertedOffer.title,
      "offer",
      "created",
      offerToInsert.category || "",
      offerToInsert.tags || [],
      offerToInsert.location || ""
    );
    try {
      await getUserInteraction({
        recentPrice: newOffer.price,
        recentCurrency: newOffer.currency,
        recentCategory: newOffer.category,
        recentLocation: newOffer.location,
        recentTags: newOffer.tags || [],
      });
    } catch (error) {
      setToast({ message: "A slight error occurred.", type: "error" });
      console.log("Failed to update user interactions.", error);
    }
    setIsLoadingOfferSave(false);
    setToast({ message: "Offer has been saved successfully", type: "success" });
    setVendor((prev) =>
      prev ? { ...prev, offers: updatedVendorOffers } : null
    );
    setVendorOffers((prev) => [
      ...prev,
      {
        ...offerToInsert,
        id: newOfferId,
        createdat: new Date().toISOString(),
        old_price: null,
        updatedat: new Date().toISOString(),
      },
    ]);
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
        .from("offers")
        .select("media")
        .eq("id", offerId)
        .single();

      if (fetchError) {
        console.error(fetchError);
        setIsLoadingConfirm(false);
        setToast({
          message: "Error fetching offer details, try again",
          type: "error",
        });
        return;
      }

      // Delete each media file from storage
      if (offer?.media && offer.media.length > 0) {
        await Promise.all(
          offer.media.map(async (media: Media) => {
            if (media.url && media.url !== "/dummy.webp") {
              try {
                const response = await fetch("/api/upload", {
                  method: "DELETE",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ url: media.url }),
                });
                const data = await response.json();
                if (!response.ok) {
                  throw new Error(data.error || "Failed to delete media");
                }
              } catch (error) {
                console.error("Error removing media:", error);
                // Continue with deletion even if a media file fails to delete
              }
            }
          })
        );
      }

      // Delete the offer from the database
      const { error: deleteError } = await supabase
        .from("offers")
        .delete()
        .eq("id", offerId);

      if (deleteError) {
        console.error(deleteError);
        setIsLoadingConfirm(false);
        setToast({
          message: "Error occurred while deleting offer, try again",
          type: "error",
        });
        return;
      }

      // Update the vendor's offers list
      const updatedVendorOffers = (vendor?.offers ?? []).filter(
        (id) => id !== offerId
      );
      const { error: updateError } = await supabase
        .from("users")
        .update({ offers: updatedVendorOffers })
        .eq("id", vendor?.id);

      if (updateError) {
        console.error(updateError);
        setIsLoadingConfirm(false);
        setToast({
          message: "Error occurred while updating vendor offers, try again",
          type: "error",
        });
        return;
      }

      setIsLoadingConfirm(false);
      setToast({
        message: "Offer and associated media have been successfully removed",
        type: "success",
      });
      setVendor((prev) =>
        prev ? { ...prev, offers: updatedVendorOffers } : null
      );
      setVendorOffers((prev) => prev.filter((o) => o.id !== offerId));
      setIsConfirm(false);
      setOfferToDelete(null);
      mutateOffers();
    } catch (error) {
      console.error(error);
      setIsLoadingConfirm(false);
      setToast({
        message: "Unexpected error occurred while deleting offer",
        type: "error",
      });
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
      setToast({
        message: "Minimum of 3 media items (images or videos) allowed.",
        type: "error",
      });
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
    const maxMedia = vendor?.ispremium ? 10 : 5;
    if (newOffer?.media && newOffer.media.length >= maxMedia) {
      setToast({
        message: `Maximum of ${maxMedia} media items (images or videos) allowed.`,
        type: "error",
      });
      return;
    }
    setNewOffer((prev) => {
      if (!prev) return prev;
      const newMedia = [
        ...(prev.media || []),
        { type: "image" as const, url: "/dummy.webp" },
      ];
      return { ...prev, media: newMedia };
    });
    setMediaFiles((prev) => [...prev, null as unknown as File]);
  };

  // Handle file upload and validation
  const handleFileUpload = async (index: number, file: File) => {
    const validImageTypes = [
      "image/jpeg",
      "image/png",
      "image/jpg",
      "image/webp",
    ];
    const validVideoTypes = ["video/mp4", "video/webm", "video/ogg"];

    const isPremiumWithMoreMedia = vendor?.ispremium;

    if (
      !validImageTypes.includes(file.type) &&
      !validVideoTypes.includes(file.type)
    ) {
      setToast({
        message:
          "Only images (JPEG, PNG, JPG, WEBP) or videos (MP4, WEBM, OGG) are allowed.",
        type: "error",
      });
      return;
    }

    if (file.type.startsWith("video") && !isPremiumWithMoreMedia) {
      setToast({
        message:
          "Currently you can upload ONLY images. Try VIP to upload videos",
        type: "error",
      });
      return;
    }

    let processedFile = file;
    let isTrimmed = false;

    if (validVideoTypes.includes(file.type)) {
      setIsProcessingVideo({ index, value: true });
      try {
        const video = document.createElement("video");
        video.src = URL.createObjectURL(file);
        await new Promise((resolve, reject) => {
          video.onloadedmetadata = () => resolve(null);
          video.onerror = () =>
            reject(new Error("Error loading video metadata"));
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
          message:
            error instanceof Error
              ? `Error processing video: ${error.message}`
              : "Error processing video.",
          type: "error",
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
    updateMedia(index, "url", objectUrl);
    updateMedia(
      index,
      "type",
      validVideoTypes.includes(file.type) ? "video" : "image"
    );

    if (isTrimmed) {
      setToast({ message: "Video trimmed to 15 seconds.", type: "success" });
    }
  };

  // Handle banner upload and validation
  const handleBannerUpload = async (file: File) => {
    setIsChangesMade(true);
    const validTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (!validTypes.includes(file.type)) {
      alert("Only images (JPEG, PNG, JPG, WEBP) are allowed.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setBannerUrl(objectUrl);
    setBannerFile(file);
    handleCustomize("banner", { type: "image", url: objectUrl });
  };

  // Save user updates
  const handleSave = async () => {
    rateLimitThis(1, 5000, `Updating brand page`);
    try {
      setIsLoadingSave(true);
      if (!vendor?.title || vendor.title.trim() === "") {
        setToast({ message: "Title cannot be empty.", type: "error" });
        return;
      }
      const sanitizedTitle = vendor.title.trim();
      if (sanitizedTitle.toLowerCase() === "new") {
        setToast({ message: 'Title cannot be "new".', type: "error" });
        return;
      }
      if (sanitizedTitle.length < 3) {
        setToast({ message: "Title must be at least 3 words.", type: "error" });
        return;
      }
      const validTitleRegex = /^[a-zA-Z0-9 ']+$/;
      if (!validTitleRegex.test(sanitizedTitle)) {
        setToast({
          message:
            "Title can only contain letters, numbers, spaces, and apostrophes.",
          type: "error",
        });
        return;
      }
      if (sanitizedTitle !== originalTitle) {
        const { data: existingUsers, error: checkError } = await supabase
          .from("users")
          .select("id")
          .eq("title", sanitizedTitle);
        if (checkError) {
          console.error(checkError);
          setToast({
            message: "Error checking title uniqueness, try again.",
            type: "error",
          });
          return;
        }
        if (
          existingUsers &&
          existingUsers.length > 0 &&
          existingUsers[0].id !== vendor.id
        ) {
          setToast({ message: "Title must be unique.", type: "error" });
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
        offerdisplay: vendor?.offerdisplay ?? undefined,
        offerhover: vendor?.offerhover ?? undefined,
      };
      if (bannerFile) {
        const formData = new FormData();
        formData.append("file", bannerFile);
        try {
          const response = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });
          const data = await response.json();
          if (!response.ok) {
            throw new Error(data.error || "Failed to upload banner");
          }
          updates.banner = { type: "image" as const, url: data.url };
        } catch (error) {
          console.error("Banner upload error:", error);
          setToast({
            message: `Failed to upload banner: ${(error as Error).message}`,
            type: "error",
          });
          return;
        }
      } else if (vendor?.banner) {
        updates.banner = vendor.banner ?? undefined; // Convert null to undefined
      }
      await updateUser(updates as Partial<CurrentUser>);
      setVendor((prev) => (prev ? { ...prev, ...updates } : null));
      setToast({ message: "Design saved successfully", type: "success" });
      setIsEditing(false);
      setBannerFile(null);
      mutateVendor();
      if (vendor?.title !== originalTitle && vendor?.title) {
        router.push(`/${vendor.title.replace(/ /g, "%20")}`);
      }
    } catch (e) {
      console.error(e);
      setToast({
        message: "Error occurred while saving brand page design, try again",
        type: "error",
      });
    } finally {
      setIsLoadingSave(false);
    }
  };

  if (!vendor) {
    if (error) console.log(error);
    // REMOVED: Infinite ReturnableComponent for not-found cases; now handled by notFound() earlier
    return (
      <ReturnableComponent /> // This now only shows for transient errors like offline, not permanent 404s
    );
  }

  const brandStyles = {
    ...(vendor.colors ?? {
      primary: "#4F7942",
      accent: "#ffae00",
      secondary: "#888888",
      topbar_background: "#ffffff",
      topbar_text: "#1a1a1a",
      body_background: "#f9f9f9",
      body_text: "#333333",
      hero_background: "#ffffff",
      hero_text: "#000000",
      brandname_text: "4F7942",
      button_text: "#ffffff",
    }),
    ...(vendor.fonts ?? {
      title: "dirt",
      heading: "bubbles",
      body: "manrope",
      action: "manrope",
    }),
  };

  // Filter offers by search keyword
  const filteredOffers = vendorOffers.filter((offer: Offer) =>
    (offer.tags ?? []).some((keyword: string) =>
      keyword.toLowerCase().includes(searchKeyword.toLowerCase())
    )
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

  return (
    <div
      className="min-h-screen w-full flex flex-col max-w-[1600px]"
      style={{
        fontFamily: brandStyles.body,
        background: brandStyles.body_background,
        color: brandStyles.body_text,
      }}
    >
      <ToastNote toast={toast} setToast={setToast} />
      {isVendor && isAnalyticsOpen && (
        <AnalyticsCard
          vendor={vendor}
          brandStyles={brandStyles}
          onClose={() => setIsAnalyticsOpen(false)}
        />
      )}
      <nav
        className="px-5 sm:px-20 lg:px-40 py-2 sm:py-3 sticky top-0 z-20 transition-all duration-500 ease-in-out bg-[var(--white)]"
        style={{
          background: brandStyles.topbar_background,
          color: brandStyles.topbar_text,
        }}
      >
        <div className="mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1
              className="text-2xl font-semibold"
              style={{
                fontFamily: brandStyles.title,
                color: brandStyles.brandname_text,
              }}
            >
              {vendor.title}
            </h1>
            {vendor.title && isVendor && (
              <ShareComponent
                share={`${process.env.NEXT_PUBLIC_APP_URL}/${normalizedTitle}`}
                setToast={setToast}
                primary={brandStyles.primary}
              />
            )}
          </div>
          <div className="hidden sm:flex items-center gap-4">
            {isVendor && (
              <button
                onClick={() => setIsAnalyticsOpen(true)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                style={{
                  border: `1px solid ${brandStyles.primary}`,
                  background: `transparent`,
                  color: brandStyles.primary,
                  fontFamily: brandStyles.action,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                }}
              >
                Analytics
              </button>
            )}
            <div className="flex flex-col items-start">
              {!isVendor ||
                ((vendor.loyalists ?? []).length > 100 && (
                  <span
                    className="text-sm flex items-center gap-2"
                    style={{ fontFamily: brandStyles.body }}
                  >
                    {(vendor.loyalists ?? []).length} Loyalist
                    {(vendor.loyalists ?? []).length !== 1 ? "s" : ""}
                  </span>
                ))}
              {/* ADDED: Progress bar for loyalist count */}
              {isVendor && (vendor.loyalists ?? []).length < 100 && (
                <span
                  className="text-xs"
                  style={{
                    fontFamily: brandStyles.body,
                    color: brandStyles.body_text,
                  }}
                >
                  {Math.min((vendor.loyalists ?? []).length, 100)}/100 to VIP
                </span>
              )}
              {isVendor && (vendor.loyalists ?? []).length < 100 && (
                <div
                  className="w-24 h-1 rounded-full mt-1"
                  style={{ background: `${brandStyles.accent}20` }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(
                        ((vendor.loyalists ?? []).length / 100) * 100,
                        100
                      )}%`,
                      background: brandStyles.accent,
                    }}
                  ></div>
                </div>
              )}
            </div>
            <span
              className="text-sm flex items-center gap-1"
              style={{ fontFamily: brandStyles.body }}
            >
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
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer flex items-center justify-center gap-2"
                style={{
                  color: isEditing
                    ? brandStyles.topbar_text
                    : brandStyles.button_text,
                  background: (vendor.loyalists ?? []).includes(
                    currentUserId ?? ""
                  )
                    ? "#88888820"
                    : brandStyles.primary,
                  fontFamily: brandStyles.action,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                }}
              >
                {(vendor.loyalists ?? []).includes(currentUserId ?? "")
                  ? "Unfollow"
                  : "Follow"}
                {isLoadingPatronize && ".."}
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                style={{
                  color: isEditing
                    ? brandStyles.topbar_text
                    : brandStyles.button_text,
                  background: isEditing ? "transparent" : brandStyles.primary,
                  fontFamily: brandStyles.action,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                  border: isEditing ? `1px solid ${brandStyles.accent}` : "0px",
                }}
              >
                {isEditing ? "Close" : "Customize"}
              </button>
            )}
            {isVendor && isEditing && (
              <button
                onClick={handleSave}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                style={{
                  color: brandStyles.button_text,
                  background: brandStyles.primary,
                  fontFamily: brandStyles.action,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                }}
              >
                {isLoadingSave ? "Saving.." : "Save"}
              </button>
            )}
          </div>
          <button
            className="sm:hidden p-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <IoMenu className="text-2xl" />
          </button>
        </div>
        {isMenuOpen && (
          <div className="sm:hidden mt-4 flex flex-col gap-4 p-4 bg-[#88888810] rounded-lg">
            <div className="flex gap-5 flex-wrap items-center">
              {isVendor && (
                <button
                  onClick={() => setIsAnalyticsOpen(true)}
                  className="p-2 px-4 text-sm hover:opacity-80 transition font-medium cursor-pointer"
                  style={{
                    border: `1px solid ${brandStyles.primary}`,
                    background: `transparent`,
                    color: brandStyles.primary,
                    fontFamily: brandStyles.action,
                    borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                  }}
                >
                  Analytics
                </button>
              )}
              <div className="flex flex-col items-start">
                {!isVendor ||
                  ((vendor.loyalists ?? []).length > 100 && (
                    <span
                      className="text-sm flex items-center gap-2"
                      style={{ fontFamily: brandStyles.body }}
                    >
                      {(vendor.loyalists ?? []).length} Loyalist
                      {(vendor.loyalists ?? []).length !== 1 ? "s" : ""}
                    </span>
                  ))}
                {/* ADDED: Progress bar for loyalist count */}
                {isVendor && (vendor.loyalists ?? []).length < 100 && (
                  <span
                    className="text-xs"
                    style={{
                      fontFamily: brandStyles.body,
                      color: brandStyles.body_text,
                    }}
                  >
                    {Math.min((vendor.loyalists ?? []).length, 100)}/100 to VIP
                  </span>
                )}
                {isVendor && (vendor.loyalists ?? []).length < 100 && (
                  <div
                    className="w-24 h-1 rounded-full mt-1"
                    style={{ background: `${brandStyles.accent}20` }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          ((vendor.loyalists ?? []).length / 100) * 100,
                          100
                        )}%`,
                        background: brandStyles.accent,
                      }}
                    ></div>
                  </div>
                )}
              </div>
              <span
                className="text-sm flex items-center gap-1"
                style={{ fontFamily: brandStyles.body }}
              >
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
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer flex justify-center items-center gap-2"
                style={{
                  background: brandStyles.primary,
                  color: brandStyles.button_text,
                  fontFamily: brandStyles.action,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                }}
              >
                {isLoadingSave ? "Saving.." : "Save"}
              </button>
            )}
            {!isVendor ? (
              <button
                onClick={handlePatronize}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer flex items-center justify-center gap-2"
                style={{
                  background: (vendor.loyalists ?? []).includes(
                    currentUserId ?? ""
                  )
                    ? "#88888820"
                    : brandStyles.primary,
                  color: isEditing
                    ? brandStyles.topbar_text
                    : brandStyles.button_text,
                  fontFamily: brandStyles.action,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                }}
              >
                {(vendor.loyalists ?? []).includes(currentUserId ?? "")
                  ? "Unfollow"
                  : "Follow"}
                {isLoadingPatronize && ".."}
              </button>
            ) : (
              <button
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 px-4 text-sm hover:opacity-80 transition font-medium w-full cursor-pointer"
                style={{
                  background: isEditing ? "transparent" : brandStyles.primary,
                  fontFamily: brandStyles.action,
                  border: isEditing ? `1px solid ${brandStyles.accent}` : "0px",
                  color: isEditing
                    ? brandStyles.topbar_text
                    : brandStyles.button_text,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                }}
              >
                {isEditing ? "Close" : "Customize"}
              </button>
            )}
          </div>
        )}
      </nav>

      <main
        onClick={() => setIsMenuOpen(false)}
        className="flex-1 mx-auto w-full"
        style={{
          background: brandStyles.body_background,
          color: brandStyles.body_text,
        }}
      >
        <section style={{ background: brandStyles.hero_background }}>
          {vendor.hero?.layout === "split" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center md:py-12">
              <div className="space-y-5 order-2 md:order-1 max-sm:px-5 sm:pl-20 lg:pl-40 max-md:flex max-md:flex-col max-md:items-center max-md:pb-5">
                <h2
                  className="text-4xl font-bold max-md:text-center"
                  style={{
                    fontFamily: brandStyles.heading,
                    color: brandStyles.primary,
                  }}
                >
                  {vendor.hero.title}
                </h2>
                <p
                  className="text-lg max-md:text-center max-w-lg"
                  style={{ fontFamily: brandStyles.body }}
                >
                  {vendor.hero.description}
                </p>
                <Link
                  href={vendor.hero.actionLink}
                  className="inline-block px-5 py-[6px] text-lg font-medium hover:opacity-80 transition"
                  style={{
                    background: brandStyles.primary,
                    color: brandStyles.button_text,
                    fontFamily: brandStyles.action,
                    borderRadius: `${vendor.hero.buttonStyle}px`,
                  }}
                >
                  {vendor.hero.actionText}
                </Link>
              </div>
              <div
                className={`md:h-[500px] h-[300px] order-1 md:order-2 ${
                  vendor.hero.bannerStyle === "rounded" ||
                  vendor.hero.bannerStyle === "normal"
                    ? "md:mr-25 max-md:m-5"
                    : ""
                }`}
              >
                <Image
                  src={
                    bannerUrl ? bannerUrl : vendor.banner?.url ?? "/dummy.webp"
                  }
                  alt={`${vendor.title} banner`}
                  width={800}
                  height={800}
                  className="h-full"
                  priority
                  style={{
                    objectFit: vendor.hero
                      ?.bannerFit as React.CSSProperties["objectFit"],
                    borderRadius: vendor.hero.bannerStyle.includes("rounded")
                      ? "24px"
                      : "0px",
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="relative sm:min-h-[80vh] h-[80vh] flex flex-col items-center justify-center">
              <Image
                className="w-full h-full sm:h-full sm:max-h-[80vh] object-contain"
                src={
                  bannerUrl
                    ? bannerUrl
                    : vendor.banner?.url ?? "/card-image.svg"
                }
                alt={`${vendor.title} banner`}
                width={800}
                height={800}
                priority
                style={{
                  objectFit: vendor.hero
                    ?.bannerFit as React.CSSProperties["objectFit"],
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="text-center p-8 flex flex-col items-center justify-center"
                  style={{
                    background: `${brandStyles.hero_background}cc`,
                    width:
                      vendor.hero?.bannerBlendWidth === "full"
                        ? "100%"
                        : "fit-content",
                    height:
                      vendor.hero?.bannerBlendWidth === "full"
                        ? "100%"
                        : "fit-content",
                    borderRadius:
                      vendor.hero?.bannerBlendWidth === "fit"
                        ? `${vendor.hero.buttonStyle}px`
                        : "0px",
                  }}
                >
                  <h2
                    className="text-4xl font-bold mb-4 max-w-2xl"
                    style={{
                      fontFamily: brandStyles.heading,
                      color: brandStyles.hero_text,
                    }}
                  >
                    {vendor.hero?.title}
                  </h2>
                  <p
                    className="text-lg mb-5 max-w-2xl"
                    style={{
                      fontFamily: brandStyles.body,
                      color: brandStyles.hero_text,
                    }}
                  >
                    {vendor.hero?.description}
                  </p>
                  <Link
                    href={vendor.hero?.actionLink ?? "#"}
                    className="inline-block px-5 py-[6px] text-lg font-medium hover:opacity-80 transition"
                    style={{
                      background: brandStyles.primary,
                      color: brandStyles.button_text,
                      fontFamily: brandStyles.action,
                      borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                    }}
                  >
                    {vendor.hero?.actionText ?? "Book Now"}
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
              <p className="mt-2">
                Add a description to showcase your brand! Use these simple
                formatting options:
              </p>
              <ul className="list-disc list-inside text-left mt-2">
                <li>
                  <strong>Bold</strong>: Wrap text with **, e.g., **bold text**
                </li>
                <li>
                  <em>Italic</em>: Wrap text with *, e.g., *italic text*
                </li>
                <li>
                  <u>Underline</u>: Wrap text with _, e.g., _underline text_
                </li>
                <li>
                  <s>Strikethrough</s>: Wrap text with ~, e.g., ~strike text~
                </li>
                <li>Links: Add URLs, e.g., https://example.com</li>
                <li>Bullet lists: Start lines with -, e.g., - Item</li>
                <li>
                  Numbered lists: Start lines with 1., 2., etc., e.g., 1. Step
                </li>
                <li>
                  Alignment: Start with -center-, -left-, or -right- on a new
                  line
                </li>
                <li>
                  Indent: Use spaces or tabs before lines for nested content
                </li>
                <li>
                  Headers: Use # for larger text, ## for 2x larger, ... , ... ,
                  ##### for largest, e.g., # Heading (ensure to start from
                  extreme left)
                </li>
              </ul>
              <p className="mt-2">
                Example: -center-
                <br /># **Welcome** to our *brand*!
                <br />- Item 1<br />- Item 2
              </p>
            </>
          )}
        </section>

        {isVendor && isEditing && (
          <div
            className="h-[600px] max-sm:h-[400px] top-[50%] max-sm:top-[70%] border-2 border-[var(--dark)] transition-all w-full duration-300 ease-in-out left-[50%] fixed rounded-2xl overflow-y-auto max-w-[70%] z-10 flex justify-center max-sm:max-w-full bg-[var(--white)]"
            style={{ transform: "translate(-50%, -50%)" }}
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
              addBankAccount={addBankAccount} // Add this
              updateBankAccount={updateBankAccount} // Add this
              removeBankAccount={removeBankAccount} // Add this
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
                aria-label="Search for offers or needs by keywords"
                placeholder="Search keywords: cheap, peppery, insurance, free, rich, furniture, etc"
                onChange={(e) => debouncedSearch(e.target.value)}
                className="text-xs flex-1 p-3 outline-none max-w-lg"
                style={{
                  background: brandStyles.body_background,
                  color: brandStyles.body_text,
                  borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                  border: `1px solid ${vendor.colors?.primary}50`,
                }}
              />
              {isVendor && (
                <button
                  onClick={handleCreateNewOffer}
                  className="px-5 text-sm font-medium hover:opacity-80 transition cursor-pointer"
                  style={{
                    background: brandStyles.primary,
                    color: brandStyles.button_text,
                    borderRadius: `${vendor.hero?.buttonStyle ?? "0"}px`,
                  }}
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

      <footer
        className="py-12 pb-20 px-5 sm:px-20 lg:px-40"
        style={{
          background: brandStyles.topbar_background || "#1a1a1a",
          color: brandStyles.topbar_text || "#ffffff",
        }}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 mb-5">
          <div className="flex flex-col gap-5">
            <div>
              <h3 className="text-xl font-bold mb-4">Contact</h3>
              <p className="text-sm" style={{ fontFamily: brandStyles.body }}>
                Email:{" "}
                <a
                  href={`mailto:${vendor.footer?.email}`}
                  className="hover:underline"
                >
                  {vendor.footer?.email}
                </a>
              </p>
              <p className="text-sm" style={{ fontFamily: brandStyles.body }}>
                Phone:{" "}
                <a
                  href={`tel:${vendor.footer?.phone}`}
                  className="hover:underline"
                >
                  {vendor.footer?.phone}
                </a>
              </p>
            </div>
            <div>
              <h3 className="text-xl font-bold mb-4">{vendor.title}</h3>
              <p className="text-sm" style={{ fontFamily: brandStyles.body }}>
                © {moment(vendor.createdat).format("MMMM D, YYYY")}
              </p>
            </div>
          </div>
          <div>
            <h3 className="text-xl font-bold mb-4">Follow Us</h3>
            <div className="flex gap-4">
              {(vendor.footer?.socialMedia ?? []).map(
                (sm: SocialMedia, index: number) => (
                  <a
                    key={index}
                    href={sm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:opacity-80 transition"
                  >
                    {socialMediaIcons[sm.platform] || (
                      <FaTwitter className="text-2xl" />
                    )}
                  </a>
                )
              )}
            </div>
          </div>
          <div>
            <h3 className="text-xl font-bold mb-4">Bank Accounts</h3>
            <div
              className="flex items-center gap-2 flex-wrap shadow-lg p-3"
              style={{
                border: `1px solid ${brandStyles.secondary}`,
                borderRadius: `${vendor.hero?.buttonStyle}px`,
              }}
            >
              {(vendor.footer?.bankAccounts ?? []).map(
                (account: z.infer<typeof BankAccountSchema>, index: number) => {
                  const bankImage = getBankImage(account.bank);
                  return (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-sm rounded-xl w-fit"
                      style={{ fontFamily: brandStyles.body }}
                    >
                      {bankImage.includes("/banks/") ? (
                        <Image
                          src={bankImage}
                          alt={account.bank}
                          width={100}
                          height={100}
                          className="w-10 h-10 object-contain"
                        />
                      ) : (
                        <span className="font-semibold">{account.bank}</span>
                      )}
                      <span>
                        -{" "}
                        <i style={{ color: brandStyles.topbar_text }}>
                          {account.name}
                        </i>{" "}
                        ({account.number})
                      </span>
                    </div>
                  );
                }
              )}
              {(vendor.footer?.bankAccounts ?? []).length === 0 && (
                <p className="text-sm" style={{ fontFamily: brandStyles.body }}>
                  No bank accounts added.
                </p>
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
        message="Are you sure you want to delete this message?"
        onCancel={() => {
          setIsConfirm(false);
          setOfferToDelete(null);
        }}
        loading={isLoadingConfirm}
        onContinue={() => deleteOffer(offerToDelete!)}
      />
      {isVendor && <NotificationIcon userId={currentUser?.id ?? null} />}
    </div>
  );
}
