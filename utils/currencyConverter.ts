import { countries, getCurrencySymbol } from '@/types';
import { formatNumber, readableNumber } from '@/utils/charFormatter';

// Map countries to their respective currencies
export const countryToCurrencyMap: { [key: string]: string } = {
  Nigeria: 'NGN',
  'United States': 'USD',
  'United Kingdom': 'GBP',
  'Eurozone': 'EUR',
  Japan: 'JPY',
  China: 'CNY',
  India: 'INR',
  Canada: 'CAD',
  Australia: 'AUD',
  Brazil: 'BRL',
  'South Africa': 'ZAR',
  Ghana: 'GHS',
  Kenya: 'KES',
  Uganda: 'UGX',
  Tanzania: 'TZS',
  Egypt: 'EGP',
  Morocco: 'MAD',
  Algeria: 'DZD',
  Tunisia: 'TND',
};

// List of Eurozone countries
const eurozoneCountries = [
  'Austria', 'Belgium', 'Cyprus', 'Estonia', 'Finland', 'France', 'Germany',
  'Greece', 'Ireland', 'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta',
  'Netherlands', 'Portugal', 'Slovakia', 'Slovenia', 'Spain'
];

// Get currency code for a country, default to USD if not found
export const getCurrencyForCountry = (country: string | null | undefined): string => {
  if (!country || !countries.includes(country)) return 'USD';
  if (eurozoneCountries.includes(country)) return 'EUR';
  return countryToCurrencyMap[country] || 'USD';
};

// Fetch exchange rate from NGN to target currency using ExchangeRate-API
export const fetchExchangeRate = async (targetCurrency: string): Promise<number> => {
  try {
    const response = await fetch(`https://api.exchangerate-api.com/v4/latest/NGN`);
    const data = await response.json();
    if (data.error) throw new Error(data.error);
    return data.rates[targetCurrency] || 1;
  } catch (error) {
    console.error('Error fetching exchange rate:', error);
    return 1; // Fallback to no conversion
  }
};

// Convert price from NGN to target currency and format with symbol
export const convertPrice = async (price: number, country: string | null | undefined): Promise<string> => {
  if (country === 'Nigeria' || !country) {
    return `${getCurrencySymbol('NGN')}${formatNumber(price)}`;
  }
  const targetCurrency = getCurrencyForCountry(country);
  const exchangeRate = await fetchExchangeRate(targetCurrency);
  const convertedPrice = price * exchangeRate;
  return `${getCurrencySymbol(targetCurrency)}${formatNumber(convertedPrice)}`;
};

// Convert price from NGN to target currency and format with symbol
export const convertPriceII = async (price: number, country: string | null | undefined): Promise<string> => {
  if (country === 'Nigeria' || !country) {
    return `${getCurrencySymbol('NGN')}${readableNumber(price)}`;
  }
  const targetCurrency = getCurrencyForCountry(country);
  const exchangeRate = await fetchExchangeRate(targetCurrency);
  const convertedPrice = price * exchangeRate;
  return `${getCurrencySymbol(targetCurrency)}${readableNumber(convertedPrice)}`;
};