import { z } from 'zod';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

export interface Toast {
  message: string;
  type: 'success' | 'error' | 'info';
}

export enum Category {
  // Food & Groceries:
   //services
  FoodDelivery = 'Food Delivery',
  Catering = 'Catering Services',
  PersonalChef = 'Personal Chef / Small Chops',
   //products
  RawFoodstuff = 'Raw Foodstuff',
  PackagedGroceries = 'Packaged Groceries',
  StreetFood = 'Street Food & Snacks',

  // Fashion & Beauty:
    //services
  Tailoring = 'Tailoring / Fashion Design',
  Makeup = 'Makeup Services',
  HairStyling = 'Hair Styling / Barbing',
   //products
  Clothing = 'Clothing',
  Accessories = 'Shoes, Bags & Jewelry',
  Cosmetics = 'Cosmetics & Skincare',

  // Real Estate & Home Services
  //services
  HouseAgent = 'House / Land Agent',
  HomeRepairs = 'Plumbing / Electrical / Carpentry',
  Cleaning = 'Cleaning & Fumigation',
  //products
  BuildingMaterials = 'Building Materials',
  Appliances = 'Home Appliances',
  Furniture = 'Furniture & Fittings',

  // Electronics & Gadgets
  //services
  PhoneRepairs = 'Phone & Computer Repairs',
  Installations = 'DSTV / CCTV / Solar Installation',
  DataVendors = 'Internet & Data Subscription',
  //products
  Smartphones = 'Smartphones & Tablets',
  HomeElectronics = 'TV / AC / Sound Systems',
  AccessoriesGadgets = 'Chargers, Earphones & Power Banks',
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
  createdat: string;
  updatedat: string;
  hero: z.infer<typeof HeroSectionSchema> | null;
  footer: z.infer<typeof FooterSchema> | null;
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
  ispremium: boolean;
  createdat: string;
  updatedat: string;
  tags: string[] | null;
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

export interface UserInteraction {
  id: string;
  userid: string;
  interactiontype: string;
  searchquery: string | null;
  tags: string[] | null;
  category: Category | null;
  pricemin: number | null;
  pricemax: number | null;
  location: string | null;
  patronizeduserid: string | null;
  createdat: string;
}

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

export interface Report {
  id: string;
  type: 'offer' | 'need' | 'comment';
  itemid: string;
  reporterid: string;
  reason: string;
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

export interface Log {
  id: string;
  error: string;
  context: Json | null;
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