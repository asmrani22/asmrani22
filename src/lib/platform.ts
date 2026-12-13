/**
 * Multi-tenant platform registry (demo layer over localStorage).
 * In production this would be backed by a real database + server auth.
 */

export type WorkshopStatus = 'pending' | 'active' | 'suspended';

export interface WorkshopAccount {
  id: string;
  ownerName: string;
  shopName: string;
  email: string;
  password: string; // demo only (plain text in localStorage)
  phone: string;
  countryId: string;
  status: WorkshopStatus;
  createdAt: string; // ISO date
  subscriptionEndsAt: string | null; // ISO date, null = unlimited/open
  planLabel: string;
}

export const WORKSHOPS_KEY = 'mobile_repair_workshops_v2';
export const AUTH_KEY = 'mobile_repair_auth_v2';

// Platform super admin defaults (secret account, only this login sees the Super Admin panel).
// The admin can change name/email/password/support phone from the Super Admin panel;
// changes are persisted under SUPER_ADMIN_KEY and login always uses the stored profile.
export const SUPER_ADMIN_EMAIL = 'superadmin@salesphone.local';
export const SUPER_ADMIN_PASSWORD = 'SuperAdmin2026';
export const SUPER_ADMIN_NAME = 'المدير العام';

// Platform support WhatsApp used on the "subscription expired" screen (default value).
export const PLATFORM_SUPPORT_PHONE = '966500000000';

// Copyright owner / developer shown in the global footer (platform_settings keys).
export const DEFAULT_COPYRIGHT_NAME = 'Albirir Ali Ahmad';
export const COPYRIGHT_NAME_KEY = 'copyright_name';
export const COPYRIGHT_LINK_KEY = 'copyright_link';
export const COPYRIGHT_UPDATED_EVENT = 'workshop-manager-copyright-updated';

export function normalizeCopyrightLink(link?: string | null): string {
  const trimmed = (link || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return `https://${trimmed}`;
}

export const SUPER_ADMIN_KEY = 'mobile_repair_superadmin_v1';

export interface SuperAdminProfile {
  name: string;
  email: string;
  password: string;
  supportPhone: string;
  copyrightName?: string;
  copyrightLink?: string;
}

const DEFAULT_SUPER_ADMIN_PROFILE: SuperAdminProfile = {
  name: SUPER_ADMIN_NAME,
  email: SUPER_ADMIN_EMAIL,
  password: SUPER_ADMIN_PASSWORD,
  supportPhone: PLATFORM_SUPPORT_PHONE,
  copyrightName: DEFAULT_COPYRIGHT_NAME,
  copyrightLink: '',
};

/** Loads the stored super admin profile (falls back to the defaults when unset/corrupt). */
export function loadSuperAdminProfile(): SuperAdminProfile {
  try {
    const raw = localStorage.getItem(SUPER_ADMIN_KEY);
    if (!raw) return { ...DEFAULT_SUPER_ADMIN_PROFILE };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.email !== 'string' || !parsed.email.trim() || typeof parsed.password !== 'string' || !parsed.password) {
      return { ...DEFAULT_SUPER_ADMIN_PROFILE };
    }
    return {
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : DEFAULT_SUPER_ADMIN_PROFILE.name,
      email: parsed.email.trim().toLowerCase(),
      password: parsed.password,
      supportPhone: typeof parsed.supportPhone === 'string' && parsed.supportPhone.trim() ? parsed.supportPhone : DEFAULT_SUPER_ADMIN_PROFILE.supportPhone,
      copyrightName: typeof parsed.copyrightName === 'string' && parsed.copyrightName.trim() ? parsed.copyrightName.trim() : DEFAULT_COPYRIGHT_NAME,
      copyrightLink: typeof parsed.copyrightLink === 'string' ? normalizeCopyrightLink(parsed.copyrightLink) : '',
    };
  } catch {
    return { ...DEFAULT_SUPER_ADMIN_PROFILE };
  }
}

export function saveSuperAdminProfile(profile: SuperAdminProfile): SuperAdminProfile {
  const normalized: SuperAdminProfile = {
    name: profile.name.trim() || DEFAULT_SUPER_ADMIN_PROFILE.name,
    email: profile.email.trim().toLowerCase(),
    password: profile.password,
    supportPhone: profile.supportPhone.trim() || DEFAULT_SUPER_ADMIN_PROFILE.supportPhone,
    copyrightName: profile.copyrightName?.trim() || DEFAULT_COPYRIGHT_NAME,
    copyrightLink: normalizeCopyrightLink(profile.copyrightLink),
  };
  try {
    localStorage.setItem(SUPER_ADMIN_KEY, JSON.stringify(normalized));
  } catch {
    // storage unavailable - ignore
  }
  try {
    window.dispatchEvent(new CustomEvent(COPYRIGHT_UPDATED_EVENT));
  } catch {
    // not in a browser window - ignore
  }
  return normalized;
}

/** Digits-only support WhatsApp number shown to workshops (expired-subscription screen). */
export function getPlatformSupportPhone(): string {
  const digits = loadSuperAdminProfile().supportPhone.replace(/[^0-9]/g, '');
  return digits || PLATFORM_SUPPORT_PHONE;
}

export function isSuperAdminEmail(email?: string | null): boolean {
  return !!email && email.trim().toLowerCase() === loadSuperAdminProfile().email;
}

export interface SubscriptionPlan {
  id: string;
  labelAr: string;
  labelEn: string;
  days: number | null; // null = unlimited
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  { id: 'trial7', labelAr: 'تجريبي 7 أيام', labelEn: '7-day trial', days: 7 },
  { id: 'month1', labelAr: 'شهر', labelEn: '1 month', days: 30 },
  { id: 'month3', labelAr: '3 أشهر', labelEn: '3 months', days: 90 },
  { id: 'year1', labelAr: 'سنة', labelEn: '1 year', days: 365 },
  { id: 'unlimited', labelAr: 'مفتوح', labelEn: 'Unlimited', days: null },
];

export function addDaysISO(days: number, from: Date = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function isSubscriptionExpired(account: Pick<WorkshopAccount, 'subscriptionEndsAt'>): boolean {
  if (!account.subscriptionEndsAt) return false;
  return new Date(account.subscriptionEndsAt).getTime() < Date.now();
}

function seedWorkshops(): WorkshopAccount[] {
  const now = new Date();
  return [
    {
      id: 'WS-SEED-1',
      ownerName: 'أحمد النور',
      shopName: 'ورشة النور لصيانة الهواتف',
      email: 'ahmed@alnoor-workshop.sd',
      password: '123456',
      phone: '249912345678',
      countryId: 'SD',
      status: 'active',
      createdAt: addDaysISO(-40, now),
      subscriptionEndsAt: addDaysISO(45, now),
      planLabel: '3 أشهر',
    },
    {
      id: 'WS-SEED-2',
      ownerName: 'محمد العتيبي',
      shopName: 'مركز الاتقان لصيانة الهواتف',
      email: 'info@aletqan.sa',
      password: '123456',
      phone: '966501234567',
      countryId: 'SA',
      status: 'pending',
      createdAt: addDaysISO(-2, now),
      subscriptionEndsAt: addDaysISO(7, now),
      planLabel: 'تجريبي 7 أيام',
    },
    {
      id: 'WS-SEED-3',
      ownerName: 'سارة خالد',
      shopName: 'ورشة الزهراء للصيانة',
      email: 'sara@alzahraa.eg',
      password: '123456',
      phone: '201012345678',
      countryId: 'EG',
      status: 'suspended',
      createdAt: addDaysISO(-95, now),
      subscriptionEndsAt: addDaysISO(-10, now),
      planLabel: 'شهر',
    },
  ];
}

export function loadWorkshops(): WorkshopAccount[] {
  try {
    const raw = localStorage.getItem(WORKSHOPS_KEY);
    if (raw === null) {
      const seeded = seedWorkshops();
      localStorage.setItem(WORKSHOPS_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WorkshopAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveWorkshops(list: WorkshopAccount[]): void {
  try {
    localStorage.setItem(WORKSHOPS_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable (private mode) - ignore
  }
}

export function findWorkshopByEmail(email: string): WorkshopAccount | undefined {
  const target = email.trim().toLowerCase();
  return loadWorkshops().find((w) => w.email.trim().toLowerCase() === target);
}

export function registerWorkshop(data: {
  ownerName: string;
  shopName: string;
  email: string;
  password: string;
  phone?: string;
  countryId: string;
}): { ok: boolean; error?: string; account?: WorkshopAccount } {
  const list = loadWorkshops();
  const email = data.email.trim().toLowerCase();
  if (list.some((w) => w.email.trim().toLowerCase() === email)) {
    return { ok: false, error: 'هذا البريد الإلكتروني مسجل مسبقاً في المنصة. جرّب تسجيل الدخول.' };
  }
  const account: WorkshopAccount = {
    id: 'WS-' + Date.now(),
    ownerName: data.ownerName.trim(),
    shopName: data.shopName.trim(),
    email,
    password: data.password,
    phone: data.phone?.trim() || '',
    countryId: data.countryId || 'SA',
    status: 'pending',
    createdAt: new Date().toISOString(),
    subscriptionEndsAt: addDaysISO(7), // 7-day trial window once approved
    planLabel: 'تجريبي 7 أيام',
  };
  saveWorkshops([...list, account]);
  return { ok: true, account };
}

/**
 * Grandfathers a pre-platform session (saved before multi-tenancy) into an
 * active, unlimited workshop account so existing users keep access.
 */
export function ensureLegacyWorkshop(user: { name: string; email: string; shopName: string; countryId?: string }): WorkshopAccount {
  const list = loadWorkshops();
  const existing = list.find((w) => w.email.trim().toLowerCase() === user.email.trim().toLowerCase());
  if (existing) return existing;
  const account: WorkshopAccount = {
    id: 'WS-LEGACY-' + Date.now(),
    ownerName: user.name || 'مدير الورشة',
    shopName: user.shopName || 'ورشتنا',
    email: user.email.trim().toLowerCase(),
    password: '', // legacy account: no password was stored originally
    phone: '',
    countryId: user.countryId || 'SA',
    status: 'active',
    createdAt: new Date().toISOString(),
    subscriptionEndsAt: null,
    planLabel: 'مفتوح',
  };
  saveWorkshops([...list, account]);
  return account;
}
