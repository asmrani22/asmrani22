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
 * Normalizes a local phone number into an international format suitable for wa.me links.
 * - Strips all non-digit characters.
 * - Handles "00" prefix.
 * - If the number already starts with the country code, it is kept as-is.
 * - If it starts with "0" (local format like 09xxxxxxxx in Sudan or 010xxxxxxx in Egypt),
 *   the leading zero is removed and the country code is prepended automatically.
 */
export function normalizePhoneForWhatsApp(phone: string, countryId?: string | null): string {
  const country = getCountry(countryId);
  const code = country.phoneCode;
  let digits = phone.replace(/[^0-9]/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith(code)) return digits;
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return code + digits;
}
