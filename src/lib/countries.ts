export interface CountryInfo {
  id: string;
  nameAr: string;
  nameEn: string;
  phoneCode: string; // international dialing code, e.g. '966'
  currencySymbolAr: string; // display symbol in Arabic UI, e.g. 'ر.س'
  currencySymbolEn: string; // display symbol in English UI, e.g. 'SAR'
  currencyCode: string; // ISO code, e.g. 'SAR'
  capitalAr: string; // capital city (Arabic), used as weather fallback location
  capitalEn: string;
  latitude: number; // capital coordinates for live weather fallback
  longitude: number;
}

export const COUNTRIES: CountryInfo[] = [
  { id: 'EG', nameAr: 'مصر', nameEn: 'Egypt', phoneCode: '20', currencySymbolAr: 'ج.م', currencySymbolEn: 'EGP', currencyCode: 'EGP', capitalAr: 'القاهرة', capitalEn: 'Cairo', latitude: 30.0444, longitude: 31.2357 },
  { id: 'SD', nameAr: 'السودان ❤️', nameEn: 'Sudan ❤️', phoneCode: '249', currencySymbolAr: 'ج.س', currencySymbolEn: 'SDG', currencyCode: 'SDG', capitalAr: 'الخرطوم', capitalEn: 'Khartoum', latitude: 15.5007, longitude: 32.5599 },
  { id: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', phoneCode: '966', currencySymbolAr: 'ر.س', currencySymbolEn: 'SAR', currencyCode: 'SAR', capitalAr: 'الرياض', capitalEn: 'Riyadh', latitude: 24.7136, longitude: 46.6753 },
  { id: 'AE', nameAr: 'الإمارات', nameEn: 'UAE', phoneCode: '971', currencySymbolAr: 'د.إ', currencySymbolEn: 'AED', currencyCode: 'AED', capitalAr: 'أبوظبي', capitalEn: 'Abu Dhabi', latitude: 24.4539, longitude: 54.3773 },
  { id: 'KW', nameAr: 'الكويت', nameEn: 'Kuwait', phoneCode: '965', currencySymbolAr: 'د.ك', currencySymbolEn: 'KWD', currencyCode: 'KWD', capitalAr: 'مدينة الكويت', capitalEn: 'Kuwait City', latitude: 29.3759, longitude: 47.9774 },
  { id: 'JO', nameAr: 'الأردن', nameEn: 'Jordan', phoneCode: '962', currencySymbolAr: 'د.أ', currencySymbolEn: 'JOD', currencyCode: 'JOD', capitalAr: 'عمّان', capitalEn: 'Amman', latitude: 31.9539, longitude: 35.9106 },
  { id: 'IQ', nameAr: 'العراق', nameEn: 'Iraq', phoneCode: '964', currencySymbolAr: 'د.ع', currencySymbolEn: 'IQD', currencyCode: 'IQD', capitalAr: 'بغداد', capitalEn: 'Baghdad', latitude: 33.3152, longitude: 44.3661 },
  { id: 'MA', nameAr: 'المغرب', nameEn: 'Morocco', phoneCode: '212', currencySymbolAr: 'د.م', currencySymbolEn: 'MAD', currencyCode: 'MAD', capitalAr: 'الرباط', capitalEn: 'Rabat', latitude: 34.0209, longitude: -6.8416 },
  { id: 'DZ', nameAr: 'الجزائر', nameEn: 'Algeria', phoneCode: '213', currencySymbolAr: 'د.ج', currencySymbolEn: 'DZD', currencyCode: 'DZD', capitalAr: 'الجزائر العاصمة', capitalEn: 'Algiers', latitude: 36.7538, longitude: 3.0588 },
];

export const DEFAULT_COUNTRY_ID = 'SA';

export function getCountry(countryId?: string | null): CountryInfo {
  return COUNTRIES.find((c) => c.id === countryId) || COUNTRIES.find((c) => c.id === DEFAULT_COUNTRY_ID)!;
}

/**
 * Normalizes a phone number into international digits-only format for wa.me links.
 * Rules are applied in order:
 * 1) Starts with '+': user entered a country code manually -> drop '+' only, use as-is.
 * 2) Starts with '00': international prefix -> drop '00', use the rest as-is.
 * 3) Length >= 11 and starts with a known country code (incl. the shop's) -> use as-is.
 * 4) Starts with a single '0' (local): drop the '0', prepend the shop's country code.
 * 5) Local without leading '0': prepend the shop's country code.
 */
export function normalizePhoneForWhatsApp(phone: string, countryId?: string | null): string {
  const code = getCountry(countryId).phoneCode;

  // Step 1 (cleaning): remove spaces and dashes, then detect a leading '+'.
  const cleaned = (phone || '').trim().replace(/[\s-]/g, '');
  const hasPlus = cleaned.startsWith('+');
  const digits = cleaned.replace(/[^0-9]/g, '');
  if (!digits) return '';

  // Rule 1: '+966...' / '+249...' -> already international, drop '+' only.
  if (hasPlus) return digits;

  // Rule 2: '00966...' -> drop '00' only, use the rest as-is.
  if (digits.startsWith('00')) return digits.slice(2);

  // Rule 3: 11+ digits already starting with a country code -> use as-is (no duplication).
  if (digits.length >= 11 && COUNTRIES.some((c) => digits.startsWith(c.phoneCode) && digits.length > c.phoneCode.length)) {
    return digits;
  }
  if (digits.length >= 11 && digits.startsWith(code)) return digits;

  // Rule 4: single leading '0' (e.g. 010..., 091...) -> drop it, add shop country code.
  if (digits.startsWith('0')) return code + digits.slice(1);

  // Rule 5: local without leading '0' -> prepend shop country code.
  return code + digits;
}
