export interface CountryInfo {
  id: string;
  nameAr: string;
  nameEn: string;
  phoneCode: string; // international dialing code, e.g. '966'
  currencySymbolAr: string; // display symbol in Arabic UI, e.g. 'ر.س'
  currencySymbolEn: string; // display symbol in English UI, e.g. 'SAR'
  currencyCode: string; // ISO code, e.g. 'SAR'
}

export const COUNTRIES: CountryInfo[] = [
  { id: 'EG', nameAr: 'مصر', nameEn: 'Egypt', phoneCode: '20', currencySymbolAr: 'ج.م', currencySymbolEn: 'EGP', currencyCode: 'EGP' },
  { id: 'SD', nameAr: 'السودان ❤️', nameEn: 'Sudan ❤️', phoneCode: '249', currencySymbolAr: 'ج.س', currencySymbolEn: 'SDG', currencyCode: 'SDG' },
  { id: 'SA', nameAr: 'السعودية', nameEn: 'Saudi Arabia', phoneCode: '966', currencySymbolAr: 'ر.س', currencySymbolEn: 'SAR', currencyCode: 'SAR' },
  { id: 'AE', nameAr: 'الإمارات', nameEn: 'UAE', phoneCode: '971', currencySymbolAr: 'د.إ', currencySymbolEn: 'AED', currencyCode: 'AED' },
  { id: 'KW', nameAr: 'الكويت', nameEn: 'Kuwait', phoneCode: '965', currencySymbolAr: 'د.ك', currencySymbolEn: 'KWD', currencyCode: 'KWD' },
  { id: 'JO', nameAr: 'الأردن', nameEn: 'Jordan', phoneCode: '962', currencySymbolAr: 'د.أ', currencySymbolEn: 'JOD', currencyCode: 'JOD' },
  { id: 'IQ', nameAr: 'العراق', nameEn: 'Iraq', phoneCode: '964', currencySymbolAr: 'د.ع', currencySymbolEn: 'IQD', currencyCode: 'IQD' },
  { id: 'MA', nameAr: 'المغرب', nameEn: 'Morocco', phoneCode: '212', currencySymbolAr: 'د.م', currencySymbolEn: 'MAD', currencyCode: 'MAD' },
  { id: 'DZ', nameAr: 'الجزائر', nameEn: 'Algeria', phoneCode: '213', currencySymbolAr: 'د.ج', currencySymbolEn: 'DZD', currencyCode: 'DZD' },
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
