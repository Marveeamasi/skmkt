import { bool } from 'sharp';
import { z } from 'zod';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

export type PremiumFeatureType = string[];

export interface Toast {
  message: string;
  type: 'success' | 'error' | 'info';
}

export const MediaSchema = z.object({
  type: z.enum(['image', 'video']),
  url: z.url(),
});

export const FontSchema = z.object({
  body: z.string(),
  title: z.string(),
  heading: z.string(),
  action: z.string(),
});

export const ColorSchema = z.object({
  accent: z.string(),
  primary: z.string(),
  secondary: z.string(),
  topbar_background: z.string(),
  topbar_text: z.string(),
  body_background: z.string(),
  body_text: z.string(),
  hero_background: z.string(),
  hero_text: z.string(),
  button_text: z.string(),
  brandname_text: z.string(),
});

export const SocialMediaSchema = z.object({
  platform: z.string(),
  url: z.url(),
});

export const BankAccountSchema = z.object({
  name: z.string(),
  number: z.number(),
  bank: z.string(),
});

export const HeroSectionSchema = z.object({
  layout: z.string(),
  title: z.string(),
  description: z.string(),
  actionText: z.string(),
  actionLink: z.url(),
  buttonStyle: z.string(),
  bannerBlendWidth: z.string(),
  bannerStyle: z.string(),
  bannerFit: z.string(),
});

export const FooterSchema = z.object({
  email: z.email(),
  phone: z.string(),
  socialMedia: z.array(SocialMediaSchema),
  bankAccounts: z.array(BankAccountSchema)
});

export enum Category {
  FoodDelivery = 'Food Delivery',
  Catering = 'Catering Services',
  PersonalChef = 'Personal Chef / Small Chops',
  RawFoodstuff = 'Raw Foodstuff',
  PackagedGroceries = 'Packaged Groceries',
  StreetFood = 'Street Food & Snacks',
  Tailoring = 'Tailoring / Fashion Design',
  Makeup = 'Makeup Services',
  HairStyling = 'Hair Styling / Barbing',
  Clothing = 'Clothing',
  Accessories = 'Shoes, Bags & Jewelry',
  Cosmetics = 'Cosmetics & Skincare',
  HouseAgent = 'House / Land Agent',
  HomeRepairs = 'Plumbing / Electrical / Carpentry', 
  Cleaning = 'Cleaning & Fumigation',
  BuildingMaterials = 'Building Materials',
  Appliances = 'Home Appliances',
  Furniture = 'Furniture & Fittings',
  PhoneRepairs = 'Phone & Computer Repairs',
  Installations = 'DSTV / CCTV / Solar Installation',
  DataVendors = 'Internet & Data Subscription',
  Smartphones = 'Smartphones & Tablets',
  HomeElectronics = 'TV / AC / Sound Systems',
  AccessoriesGadgets = 'Chargers, Earphones & Power Banks',
  Art= 'Art work & crafts',
  GraphicDesign = 'Graphic Design & Digital services',
  EventPlanning = 'Event Planning',
  Printing = 'Printing & Branding',
  Logistics = 'Logistics & Delivery',
  Cars = 'Cars & Vehicles',
  SpareParts = 'Spare Parts & Accessories',
  CarRepairs = 'Car Repairs / Mechanics',
  CarWash = 'Car Wash / Detailing',
  Rentals = 'Event Rentals / Equipment Hire',
}

export interface User {
  id: string;
  email: string;
  title: string | null;
  banner: z.infer<typeof MediaSchema> | null;
  fonts: z.infer<typeof FontSchema> | null;
  colors: z.infer<typeof ColorSchema> | null;
  about: string | null;
  otp: string | null;
  loyalists: string[] | null;
  offers: string[] | null;
  ispremium: boolean;
  country: string | null;
  sub: string | null;
  subbed: boolean;
  createdat: string;
  updatedat: string;
  hero: z.infer<typeof HeroSectionSchema> | null;
  footer: z.infer<typeof FooterSchema> | null;
  offerdisplay: string | null;
  offerhover: string | null;
  visits: number | null;
  sub_type: string | null;
  sub_expiry: string | null;
  payment_status:  string | null;
  payment_ref: string | null;
}

export interface Offer {
  id: string;
  vendorid: string;
  title: string;
  description: string | null;
  category: Category | null;
  price: number | null;
  priceunit: string | null;
  currency: string | null;
  location: string | null;
  media: z.infer<typeof MediaSchema>[] | null;
  approvals: string[] | null;
  disapprovals: string[] | null;
  commentlength: number;
  createdat: string;
  updatedat: string;
  tags: string[] | null;
  is_premium: boolean;
  old_price: string | null;
  premium_features: PremiumFeatureType; // its array of strings[can be either of: "alert on relevant needs", "more media"]
  premium_payment_ref: string | null;
}

export interface Need {
  id: string;
  customerid: string;
  title: string;
  description: string | null;
  category: Category | null;
  price: number | null;
  priceunit: string | null;
  currency: string | null;
  location: string | null;
  createdat: string;
  updatedat: string;
  tags: string[] | null;
}

export interface Interactions {
    recentCategory?: string | null;
    recentPrice?: number | null;
    recentLocation?: string | null;
    recentCurrency?: string | null;
    recentTags?: string[];
  };

export interface Media {
  type: 'image' | 'video';
  url: string;
}

export interface SocialMedia {
  platform: string;
  url: string;
}

export interface BankAccount {
  name: string;
  bank: string;
  number: number;
}

export interface HeroSection {
  layout: string;
  title: string;
  description: string;
  actionText: string;
  actionLink: string;
  buttonStyle: string;
  bannerBlendWidth: string;
  bannerStyle: string;
  bannerFit: string;
}

export interface Footer {
  email: string;
  phone: string;
  socialMedia: SocialMedia[];
  bankAccounts: BankAccount[];
}

export interface Comment {
  id: string;
  offerid: string;
  userid: string;
  comment: string;
  createdat: string;
}

export type ChatType = 'need' | 'offer';

export interface Message {
  id: string;
  senderid: string;
  receiverid: string;
  type: ChatType;
  itemid: string;
  content: string;
  createdat: string;
}

export type NotificationType = 'welcome' | 'chat message' | 'others';

export interface Notification {
  id: string;
  userid: string;
  senderid?: string;
  type: NotificationType;
  itemid?: string;
  message: string;
  isread: boolean;
  createdat: string;
  itemtype?: string;
}

export interface NavigatorNetwork extends Navigator {
  connection?: NetworkInformation;
  mozConnection?: NetworkInformation;
  webkitConnection?: NetworkInformation;
}

export interface NetworkInformation extends EventTarget {
  effectiveType: string;
  downlink: number;
  addEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions): void;
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions): void;
}

export const getCurrencySymbol = (code: string): string => {
  const currencyMap: { [key: string]: string } = {
    USD: '$',
    EUR: '€',
    JPY: '¥',
    GBP: '£',
    CNY: '¥',
    INR: '₹',
    NGN: '₦',
    ZAR: 'R',
    BRL: 'R$',
    CAD: 'C$',
    AUD: 'A$',
    CHF: 'CHF',
    SAR: '﷼',
  };
  return currencyMap[code.toUpperCase()] || code;
};

export const currencyCodes = [
  "NGN",
  "USD",
  // "EUR","JPY","GBP","CNY","CHF","INR","CAD","AUD","BRL","ZAR","SAR"
  ];

// Add the getBankImage function after getCurrencySymbol
export const getBankImage = (bankName: string): string => {
  const bankMap: { [key: string]: string } = {
    'access bank plc': '/banks/access-bank-plc.webp',
    'gtbank plc': '/banks/gtbank-plc.webp',
    'zenith bank plc': '/banks/zenith-bank-plc.webp',
    'first bank of nigeria': '/banks/first-bank-of-nigeria.webp',
    'united-bank-for-africa': '/banks/united-bank-for-africa.webp',
    'fidelity bank plc': '/banks/fidelity-bank-plc.webp',
    'stanbic ibtc': '/banks/stanbic-ibtc.webp',
    'ecobank': '/banks/ecobank.webp',
    'union bank of nigeria': '/banks/union-bank-of-nigeria.webp',
    'sterling bank': '/banks/sterling-bank.webp',
    'paypal': '/banks/paypal.webp',
    'opay': '/banks/opay.webp',
    'palmpay': '/banks/palmpay.webp',
  };
  return bankMap[bankName.toLowerCase()] || bankName;
};

export type MessageType = 'success' | 'error' | 'warning' | 'info';

export interface KnownError {
  message?: string;
  type?: MessageType;
}

export const themes = [
  {
    name: 'Default',
    colors: {
      primary: '#4F7942',
      accent: '#ffae00',
      secondary: '#f0fff7',
      topbar_background: '#f0fff7',
      topbar_text: '#1a1a1a',
      body_background: '#ffffff',
      body_text: '#333333',
      hero_background: '#f0fff7',
      hero_text: '#000000',
      brandname_text: "#4F7942",
      button_text: "#ffffff"
    },
    fonts: { title: 'caveat', heading: 'caveat', body: 'manrope', action: 'manrope' },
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
  },
  {
    name: 'Modern',
    colors: {
      primary: '#1d3e87',
      accent: '#48737a',
      secondary: '#c7c7c7',
      topbar_background: '#2e2f33',
      topbar_text: '#ffffff',
      body_background: '#ffffff',
      body_text: '#000000',
      hero_background: '#f2f2f2',
      hero_text: '#1d3e87',
      brandname_text: '#ffffff',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'manufacturing', heading: 'comfortaa', body: 'inter', action: 'poppins' },
    hero: {
      layout: 'center',
      title: 'Innovate with Us',
      description: 'Join the future of technology with our cutting-edge solutions.',
      actionText: 'Get Started',
      actionLink: '#about',
      buttonStyle: '9',
      bannerBlendWidth: 'full',
      bannerStyle: 'rounded',
      bannerFit: 'contain',
    },
  },
  {
    name: 'Minimal',
    colors: {
      primary: '#374151',
      accent: '#103889',
      secondary: '#E5E7EB',
      topbar_background: '#F3f4f6',
      topbar_text: '#4B5563',
      body_background: '#FAFAFA',
      body_text: '#374151',
      hero_background: '#F3F4F6',
      hero_text: '#111827',
      brandname_text: '#374151',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'opensans', heading: 'quicksand', body: 'inter', action: 'oxygen' },
    hero: {
      layout: 'split',
      title: 'Simplicity at Its Best',
      description: 'Experience clarity and elegance in every detail.',
      actionText: 'Explore More',
      actionLink: '#about',
      buttonStyle: '9',
      bannerBlendWidth: 'full',
      bannerStyle: 'normal',
      bannerFit: 'contain',
    },
  },
  {
    name: 'Vibrant',
    colors: {
      primary: '#Ff7b00',
      accent: '#feedbe',
      secondary: '#0a0a0a',
      topbar_background: '#080808',
      topbar_text: '#FFFFFF',
      body_background: '#0d0c0c',
      body_text: '#F9FAFB',
      hero_background: '#080808',
      hero_text: '#FFFFFF',
      brandname_text: '#feedbe',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'bubbles', heading: 'poppins', body: 'lexend', action: 'lexend' },
    hero: {
      layout: 'centered',
      title: 'Unleash Your Creativity',
      description: 'Bold designs and vibrant experiences await you!',
      actionText: 'Dive In',
      actionLink: '#offers',
      buttonStyle: '24',
      bannerBlendWidth: 'fit',
      bannerStyle: 'normal full',
      bannerFit: 'cover',
    },
  },
  {
    name: 'Elegant',
    colors: {
      primary: '#9126d9',
      accent: '#c16701',
      secondary: '#f6f0ff',
      topbar_background: '#FAF7F5',
      topbar_text: '#1F2937',
      body_background: '#FFFFFF',
      body_text: '#374151',
      hero_background: '#281b2c',
      hero_text: '#ffffff',
      brandname_text: '#9126d9',
      button_text: '#FFFFFF',
    },
    fonts: { title: 'pacifico', heading: 'playfair', body: 'outfit', action: 'outfit' },
    hero: {
      layout: 'centered',
      title: 'Timeless Elegance',
      description: 'Crafted with sophistication for a lasting impression.',
      actionText: 'Discover Now',
      actionLink: '#offers',
      buttonStyle: '0',
      bannerBlendWidth: 'full',
      bannerStyle: 'normal full',
      bannerFit: 'cover',
    },
  },
];

export interface defaultTheme {
    name: string;
    colors: {
        primary: string;
        accent: string;
        secondary: string;
        topbar_background: string;
        topbar_text: string;
        body_background: string;
        body_text: string;
        hero_background: string;
        hero_text: string;
        brandname_text: string;
        button_text: string;
    };
    fonts: {
        title: string;
        heading: string;
        body: string;
        action: string;
    };
    hero: {
        layout: string;
        title: string;
            description: string;
        actionText: string;
        actionLink: string;
        buttonStyle: string;
        bannerBlendWidth: string;
        bannerStyle: string;
        bannerFit: string;
    };
}
