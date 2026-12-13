/**
 * Supabase data layer.
 * - Workshops + tickets + inventory + expenses + suppliers + technicians +
 *   shop settings all live in Supabase, scoped by workshop_id.
 * - Guest (demo) mode never touches Supabase: it stays on local demo data.
 * - Writes strip unknown columns on the fly, so the app keeps working even
 *   before/after parts of supabase/schema.sql are applied.
 */
import { supabase } from './supabase';
import { getCountry } from './countries';
import {
  addDaysISO,
  WorkshopAccount,
  WorkshopStatus,
  DEFAULT_COPYRIGHT_NAME,
  COPYRIGHT_NAME_KEY,
  COPYRIGHT_LINK_KEY,
  COPYRIGHT_UPDATED_EVENT,
  normalizeCopyrightLink,
} from './platform';
import { ExpenseItem, InventoryItem, RepairItem, RepairStatus, ShopSettings, Supplier, Technician } from '@/types/repair';

type Row = Record<string, unknown>;

export const PENDING_WORKSHOP_KEY = 'mobile_repair_pending_workshop_v1';
export const DEFAULT_SUPPORT_PHONE = '966500000000';

export interface WorkshopProfile extends WorkshopAccount {
  userId: string | null;
  role: string; // 'workshop' | 'super_admin'
  whatsapp: string;
  currencyCode: string;
}

export interface PendingWorkshopRegistration {
  userId?: string;
  ownerName: string;
  shopName: string;
  email: string;
  phone: string;
  countryId: string;
}

export interface PublicTicketSearchResult {
  tickets: RepairItem[];
  shopName?: string;
  shopPhone?: string;
  shopAddress?: string;
  countryId?: string;
}

// ---------------- helpers ----------------

function str(v: unknown): string {
  if (typeof v === 'string') return v;
  if (v === null || v === undefined) return '';
  return String(v);
}

function num(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(str(v));
  return Number.isFinite(n) ? n : 0;
}

function stripUndefined(obj: Row): Row {
  const out: Row = {};
  Object.entries(obj).forEach(([k, v]) => {
    if (v !== undefined) out[k] = v;
  });
  return out;
}

/** Extracts a missing column name from a PostgREST/Postgres error message. */
function extractMissingColumn(error: { message?: string; details?: unknown } | null): string | null {
  const msg = `${error?.message || ''} ${typeof error?.details === 'string' ? error.details : ''}`;
  const patterns = [
    /'([a-zA-Z_][a-zA-Z0-9_]*)' column/,
    /column [a-zA-Z0-9_.]*?\.?([a-zA-Z_][a-zA-Z0-9_]*) does not exist/,
    /Could not find the '([a-zA-Z_][a-zA-Z0-9_]*)'/,
  ];
  for (const p of patterns) {
    const m = msg.match(p);
    if (m) return m[1];
  }
  return null;
}

async function insertRow(table: string, payload: Row): Promise<Row | null> {
  const current = stripUndefined({ ...payload });
  for (let i = 0; i < 30; i++) {
    const res = await supabase.from(table).insert(current).select().single();
    if (!res.error) return res.data as Row;
    const col = extractMissingColumn(res.error);
    if (col && col in current) {
      delete current[col];
      continue;
    }
    console.error(`[db] insert into ${table} failed:`, res.error.message);
    return null;
  }
  return null;
}

async function updateRowById(table: string, id: string, payload: Row): Promise<Row | null> {
  const current = stripUndefined({ ...payload });
  for (let i = 0; i < 30; i++) {
    const res = await supabase.from(table).update(current).eq('id', id).select().maybeSingle();
    if (!res.error) return res.data as Row | null;
    const col = extractMissingColumn(res.error);
    if (col && col in current) {
      delete current[col];
      continue;
    }
    console.error(`[db] update ${table} failed:`, res.error.message);
    return null;
  }
  return null;
}

async function upsertRow(table: string, payload: Row, onConflict: string): Promise<Row | null> {
  const current = stripUndefined({ ...payload });
  for (let i = 0; i < 30; i++) {
    const res = await supabase.from(table).upsert(current, { onConflict }).select().maybeSingle();
    if (!res.error) return res.data as Row | null;
    const col = extractMissingColumn(res.error);
    if (col && col in current) {
      delete current[col];
      continue;
    }
    console.error(`[db] upsert into ${table} failed:`, res.error.message);
    return null;
  }
  return null;
}

async function upsertRowDetailed(
  table: string,
  payload: Row,
  onConflict: string
): Promise<{ data: Row | null; error?: string }> {
  const current = stripUndefined({ ...payload });
  let lastError = 'Unknown error';
  for (let i = 0; i < 30; i++) {
    const res = await supabase.from(table).upsert(current, { onConflict }).select().maybeSingle();
    if (!res.error) return { data: res.data as Row | null };
    lastError = res.error.message;
    const col = extractMissingColumn(res.error);
    if (col && col in current) {
      delete current[col];
      continue;
    }
    console.error(`[db] upsert into ${table} failed:`, res.error.message);
    return { data: null, error: res.error.message };
  }
  return { data: null, error: lastError };
}

async function updateRowDetailed(
  table: string,
  id: string,
  payload: Row
): Promise<{ data: Row | null; error?: string }> {
  const current = stripUndefined({ ...payload });
  let lastError = 'Unknown error';
  for (let i = 0; i < 30; i++) {
    const res = await supabase.from(table).update(current).eq('id', id).select().maybeSingle();
    if (!res.error) return { data: res.data as Row | null };
    lastError = res.error.message;
    const col = extractMissingColumn(res.error);
    if (col && col in current) {
      delete current[col];
      continue;
    }
    console.error(`[db] update ${table} failed:`, res.error.message);
    return { data: null, error: res.error.message };
  }
  return { data: null, error: lastError };
}

async function insertRowDetailed(
  table: string,
  payload: Row
): Promise<{ data: Row | null; error?: string }> {
  const current = stripUndefined({ ...payload });
  let lastError = 'Unknown error';
  for (let i = 0; i < 30; i++) {
    const res = await supabase.from(table).insert(current).select().single();
    if (!res.error) return { data: res.data as Row };
    lastError = res.error.message;
    const col = extractMissingColumn(res.error);
    if (col && col in current) {
      delete current[col];
      continue;
    }
    console.error(`[db] insert into ${table} failed:`, res.error.message);
    return { data: null, error: res.error.message };
  }
  return { data: null, error: lastError };
}

async function deleteRowById(table: string, id: string): Promise<boolean> {
  const res = await supabase.from(table).delete().eq('id', id);
  if (res.error) {
    console.error(`[db] delete from ${table} failed:`, res.error.message);
    return false;
  }
  return true;
}

// ---------------- workshops ----------------

export function rowToWorkshopProfile(row: Row): WorkshopProfile {
  const ownerName = str(row.owner_name);
  const status = (str(row.status) || 'pending') as WorkshopStatus;
  return {
    id: str(row.id),
    userId: row.user_id ? str(row.user_id) : null,
    ownerName,
    shopName: str(row.shop_name) || ownerName,
    email: str(row.email).toLowerCase(),
    password: '',
    phone: str(row.phone),
    whatsapp: str(row.whatsapp) || str(row.phone),
    countryId: str(row.country) || 'SA',
    currencyCode: str(row.currency),
    role: str(row.role) || 'workshop',
    status: status === 'active' || status === 'suspended' ? status : 'pending',
    createdAt: str(row.created_at),
    subscriptionEndsAt: row.subscription_end ? str(row.subscription_end) : null,
    planLabel: str(row.plan_label) || '—',
  };
}

export async function fetchWorkshopByUserId(userId: string): Promise<WorkshopProfile | null> {
  const res = await supabase.from('workshops').select('*').eq('user_id', userId).maybeSingle();
  if (res.error) {
    console.error('[db] fetchWorkshopByUserId failed:', res.error.message);
    return null;
  }
  return res.data ? rowToWorkshopProfile(res.data as Row) : null;
}

export async function fetchWorkshopById(id: string): Promise<WorkshopProfile | null> {
  const res = await supabase.from('workshops').select('*').eq('id', id).maybeSingle();
  if (res.error) {
    console.error('[db] fetchWorkshopById failed:', res.error.message);
    return null;
  }
  return res.data ? rowToWorkshopProfile(res.data as Row) : null;
}

export async function fetchWorkshopByEmail(email: string): Promise<WorkshopProfile | null> {
  const res = await supabase
    .from('workshops')
    .select('*')
    .eq('email', email.trim().toLowerCase())
    .maybeSingle();
  if (res.error) {
    console.error('[db] fetchWorkshopByEmail failed:', res.error.message);
    return null;
  }
  return res.data ? rowToWorkshopProfile(res.data as Row) : null;
}

export async function fetchAllWorkshops(): Promise<WorkshopProfile[]> {
  const res = await supabase.from('workshops').select('*').order('created_at', { ascending: false });
  if (res.error) {
    console.error('[db] fetchAllWorkshops failed:', res.error.message);
    return [];
  }
  return ((res.data as Row[]) || []).map(rowToWorkshopProfile);
}

export async function createWorkshopForUser(
  data: PendingWorkshopRegistration & { userId: string }
): Promise<WorkshopProfile | null> {
  const payload: Row = {
    user_id: data.userId,
    owner_name: data.ownerName.trim(),
    shop_name: data.shopName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone?.trim() || '',
    whatsapp: (data.phone?.trim() || '').replace(/[^0-9]/g, ''),
    country: data.countryId || 'SA',
    currency: getCountry(data.countryId).currencyCode,
    role: 'workshop',
    status: 'pending',
    subscription_end: addDaysISO(7),
    plan_label: 'تجريبي 7 أيام',
  };
  // Upsert semantics keyed by user_id: insert a fresh pending row, and if
  // one already exists for this auth user, update it instead of duplicating.
  let row = await insertRow('workshops', payload);
  if (!row) row = await upsertRow('workshops', payload, 'user_id');
  return row ? rowToWorkshopProfile(row) : null;
}

/** Applies a partial workshop patch directly via supabase.from('workshops').update(...). */
export async function patchWorkshopRow(id: string, patch: Partial<WorkshopAccount>): Promise<boolean> {
  const payload: Row = {};
  if (patch.ownerName !== undefined) payload.owner_name = patch.ownerName;
  if (patch.shopName !== undefined) payload.shop_name = patch.shopName;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.phone !== undefined) {
    payload.phone = patch.phone;
    payload.whatsapp = (patch.phone || '').replace(/[^0-9]/g, '');
  }
  if (patch.countryId !== undefined) {
    payload.country = patch.countryId;
    payload.currency = getCountry(patch.countryId).currencyCode;
  }
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.subscriptionEndsAt !== undefined) payload.subscription_end = patch.subscriptionEndsAt;
  if (patch.planLabel !== undefined) payload.plan_label = patch.planLabel;
  const row = await updateRowById('workshops', id, payload);
  return !!row;
}

export async function updateWorkshopById(id: string, account: WorkshopAccount): Promise<boolean> {
  const row = await updateRowById('workshops', id, {
    owner_name: account.ownerName,
    shop_name: account.shopName,
    email: account.email,
    phone: account.phone,
    whatsapp: (account.phone || '').replace(/[^0-9]/g, ''),
    country: account.countryId,
    currency: getCountry(account.countryId).currencyCode,
    status: account.status,
    subscription_end: account.subscriptionEndsAt,
    plan_label: account.planLabel,
  });
  return !!row;
}

/** Adopts an orphan workshop row (user_id is null) for the signed-in auth user. */
export async function claimWorkshopRow(workshopId: string, userId: string): Promise<void> {
  await supabase.from('workshops').update({ user_id: userId }).eq('id', workshopId);
}

// ---------------- pending registration (email-confirmation flows) ----------------

export function savePendingRegistration(data: PendingWorkshopRegistration): void {
  try {
    localStorage.setItem(PENDING_WORKSHOP_KEY, JSON.stringify(data));
  } catch {
    // storage unavailable - ignore
  }
}

export function loadPendingRegistration(): PendingWorkshopRegistration | null {
  try {
    const raw = localStorage.getItem(PENDING_WORKSHOP_KEY);
    return raw ? (JSON.parse(raw) as PendingWorkshopRegistration) : null;
  } catch {
    return null;
  }
}

export function clearPendingRegistration(): void {
  try {
    localStorage.removeItem(PENDING_WORKSHOP_KEY);
  } catch {
    // ignore
  }
}

/**
 * Resolves the workshop profile for an authenticated Supabase user:
 * by user_id, else by email (adopting the row), else completes a pending
 * registration saved during sign-up (when email confirmation delayed it).
 */
export async function resolveWorkshopForUser(user: {
  id: string;
  email?: string;
}): Promise<WorkshopProfile | null> {
  let profile = await fetchWorkshopByUserId(user.id);
  if (profile) return profile;

  const email = (user.email || '').trim().toLowerCase();
  if (email) {
    const byEmail = await fetchWorkshopByEmail(email);
    if (byEmail) {
      if (!byEmail.userId) await claimWorkshopRow(byEmail.id, user.id);
      return { ...byEmail, userId: user.id };
    }
  }

  const pending = loadPendingRegistration();
  if (pending && pending.email.trim().toLowerCase() === email) {
    const created = await createWorkshopForUser({ ...pending, userId: user.id });
    if (created) {
      clearPendingRegistration();
      return created;
    }
  }
  return null;
}

// ---------------- platform settings ----------------

export async function fetchPlatformSupportPhone(): Promise<string> {
  try {
    const res = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'support_whatsapp')
      .maybeSingle();
    const digits = str((res.data as Row | null)?.value).replace(/[^0-9]/g, '');
    if (digits) return digits;
  } catch {
    // fall through to defaults
  }
  return DEFAULT_SUPPORT_PHONE;
}

export async function savePlatformSupportPhone(phone: string): Promise<void> {
  const digits = phone.replace(/[^0-9]/g, '') || DEFAULT_SUPPORT_PHONE;
  await upsertRow('platform_settings', { key: 'support_whatsapp', value: digits }, 'key');
}

export interface PlatformCopyright {
  name: string;
  link: string;
}

export async function fetchPlatformSettingValue(key: string): Promise<string> {
  try {
    const res = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    return str((res.data as Row | null)?.value);
  } catch {
    return '';
  }
}

export async function savePlatformSettingValue(key: string, value: string): Promise<void> {
  await upsertRow('platform_settings', { key, value }, 'key');
}

export async function fetchPlatformCopyright(): Promise<PlatformCopyright> {
  const [nameRaw, linkRaw] = await Promise.all([
    fetchPlatformSettingValue(COPYRIGHT_NAME_KEY),
    fetchPlatformSettingValue(COPYRIGHT_LINK_KEY),
  ]);
  return {
    name: nameRaw.trim() || DEFAULT_COPYRIGHT_NAME,
    link: normalizeCopyrightLink(linkRaw),
  };
}

export async function savePlatformCopyright(
  name: string,
  link: string
): Promise<PlatformCopyright> {
  const normalizedName = name.trim() || DEFAULT_COPYRIGHT_NAME;
  const normalizedLink = normalizeCopyrightLink(link);
  await savePlatformSettingValue(COPYRIGHT_NAME_KEY, normalizedName);
  await savePlatformSettingValue(COPYRIGHT_LINK_KEY, normalizedLink);
  try {
    window.dispatchEvent(new CustomEvent(COPYRIGHT_UPDATED_EVENT));
  } catch {
    // not in a browser window - ignore
  }
  return { name: normalizedName, link: normalizedLink };
}

// ---------------- workshops community & app reviews ----------------

export const COMMUNITY_UPDATED_EVENT = 'workshop-manager-community-updated';

export interface CommunityPost {
  id: string;
  workshopId: string | null;
  authorName: string;
  shopName: string;
  countryId: string;
  category: string;
  content: string;
  likesCount: number;
  adminReply: string | null;
  adminReplyAt: string | null;
  createdAt: string;
}

export interface CommunityPostLike {
  postId: string;
  userId: string;
  workshopId?: string;
}

export interface ToggleCommunityLikeResult {
  ok: boolean;
  liked: boolean;
  likesCount?: number;
  error?: string;
}

export interface AppReview {
  id: string;
  workshopId: string | null;
  authorName: string;
  shopName: string;
  countryId: string;
  rating: number;
  reviewText: string;
  adminReply: string | null;
  adminReplyAt: string | null;
  createdAt: string;
}

export function rowToCommunityPost(row: Row): CommunityPost {
  return {
    id: str(row.id),
    workshopId: row.workshop_id ? str(row.workshop_id) : null,
    authorName: str(row.author_name),
    shopName: str(row.shop_name),
    countryId: str(row.country_id) || 'SA',
    category: str(row.category) || 'نصائح عامة',
    content: str(row.content),
    likesCount: num(row.likes_count),
    adminReply: row.admin_reply ? str(row.admin_reply) : null,
    adminReplyAt: row.admin_reply_at ? str(row.admin_reply_at) : null,
    createdAt: str(row.created_at),
  };
}

export function rowToAppReview(row: Row): AppReview {
  const rating = Math.round(num(row.rating));
  return {
    id: str(row.id),
    workshopId: row.workshop_id ? str(row.workshop_id) : null,
    authorName: str(row.author_name),
    shopName: str(row.shop_name),
    countryId: str(row.country_id) || 'SA',
    rating: rating >= 1 && rating <= 5 ? rating : 5,
    reviewText: str(row.review_text),
    adminReply: row.admin_reply ? str(row.admin_reply) : null,
    adminReplyAt: row.admin_reply_at ? str(row.admin_reply_at) : null,
    createdAt: str(row.created_at),
  };
}

export async function fetchCommunityPosts(): Promise<CommunityPost[]> {
  try {
    const res = await supabase
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (res.error) {
      console.error('[db] fetch community_posts failed:', res.error.message);
      return [];
    }
    return ((res.data as Row[] | null) || []).map(rowToCommunityPost);
  } catch {
    return [];
  }
}

export async function fetchCommunityPostLikes(): Promise<CommunityPostLike[]> {
  const candidates = ['post_id,user_id,workshop_id', 'post_id,user_id', 'post_id,workshop_id'];
  for (const cols of candidates) {
    try {
      const res = await supabase.from('community_post_likes').select(cols);
      if (!res.error) {
        return (((res.data as unknown) as Row[] | null) || []).map((row) => ({
          postId: str(row.post_id),
          userId: str(row.user_id),
          workshopId: row.workshop_id ? str(row.workshop_id) : undefined,
        }));
      }
      const col = extractMissingColumn(res.error);
      if (col && cols.includes(col)) continue;
      console.error('[db] fetch community_post_likes failed:', res.error.message);
      return [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function insertCommunityPost(input: {
  workshopId: string | null;
  authorName: string;
  shopName: string;
  countryId: string;
  category: string;
  content: string;
}): Promise<{ data: CommunityPost | null; error?: string }> {
  const result = await insertRowDetailed('community_posts', {
    workshop_id: input.workshopId || null,
    author_name: input.authorName?.trim() || 'صاحب ورشة',
    shop_name: input.shopName?.trim() || 'ورشة',
    country_id: input.countryId || 'SA',
    category: input.category?.trim() || 'نصائح عامة',
    content: input.content?.trim() || '',
    admin_reply: null,
    admin_reply_at: null,
  });
  return { data: result.data ? rowToCommunityPost(result.data) : null, error: result.error };
}

async function countPostLikes(postId: string): Promise<number | null> {
  const res = await supabase
    .from('community_post_likes')
    .select('post_id')
    .eq('post_id', postId);
  if (res.error) return null;
  return (res.data || []).length;
}

export async function toggleCommunityPostLike(
  postId: string,
  userId: string | null,
  workshopId: string | null,
  currentLikesCount: number
): Promise<ToggleCommunityLikeResult> {
  if (!userId && !workshopId) {
    return { ok: false, liked: false, error: 'لم يتم تحديد المستخدم الحالي' };
  }

  let identityCol: 'user_id' | 'workshop_id' | null = null;
  let identityVal = '';
  let wasLiked = false;

  const checkBy = async (col: 'user_id' | 'workshop_id', val: string) => {
    const res = await supabase
      .from('community_post_likes')
      .select('post_id')
      .eq('post_id', postId)
      .eq(col, val)
      .maybeSingle();
    return res;
  };

  if (userId) {
    const res = await checkBy('user_id', userId);
    if (!res.error) {
      identityCol = 'user_id';
      identityVal = userId;
      wasLiked = !!res.data;
    } else if (extractMissingColumn(res.error) === 'user_id' && workshopId) {
      identityCol = 'workshop_id';
      identityVal = workshopId;
    } else {
      return { ok: false, liked: false, error: res.error.message };
    }
  }
  if (!identityCol && workshopId) {
    identityCol = 'workshop_id';
    identityVal = workshopId;
  }
  if (identityCol === 'workshop_id' && userId && !wasLiked) {
    const res = await checkBy('workshop_id', workshopId as string);
    if (!res.error) wasLiked = !!res.data;
    else if (userId) {
      identityCol = 'user_id';
      identityVal = userId;
    }
  } else if (identityCol === 'workshop_id' && !userId) {
    const res = await checkBy('workshop_id', identityVal);
    if (res.error) return { ok: false, liked: false, error: res.error.message };
    wasLiked = !!res.data;
  }

  let newLiked = false;
  if (wasLiked) {
    const del = await supabase
      .from('community_post_likes')
      .delete()
      .eq('post_id', postId)
      .eq(identityCol as string, identityVal);
    if (del.error) {
      return { ok: false, liked: true, error: del.error.message };
    }
    newLiked = false;
  } else {
    const payloads: Row[] = [];
    if (userId && workshopId) {
      payloads.push({ post_id: postId, user_id: userId, workshop_id: workshopId });
      payloads.push({ post_id: postId, user_id: userId });
      payloads.push({ post_id: postId, workshop_id: workshopId });
    } else if (userId) {
      payloads.push({ post_id: postId, user_id: userId });
    } else if (workshopId) {
      payloads.push({ post_id: postId, workshop_id: workshopId });
    }
    let inserted = false;
    let lastError = 'Unknown error';
    for (const payload of payloads) {
      const res = await supabase.from('community_post_likes').insert(payload);
      if (!res.error) {
        inserted = true;
        break;
      }
      lastError = res.error.message;
      const col = extractMissingColumn(res.error);
      if (col === 'user_id' || col === 'workshop_id') continue;
      if (/duplicate key|unique/i.test(res.error.message)) {
        inserted = true;
        break;
      }
      return { ok: false, liked: false, error: res.error.message };
    }
    if (!inserted) return { ok: false, liked: false, error: lastError };
    newLiked = true;
  }

  const counted = await countPostLikes(postId);
  const newCount =
    counted !== null ? counted : Math.max(0, currentLikesCount + (newLiked ? 1 : -1));
  const upd = await updateRowDetailed('community_posts', postId, { likes_count: newCount });
  return { ok: true, liked: newLiked, likesCount: newCount, error: upd.error };
}

export async function saveCommunityPostAdminReply(
  id: string,
  reply: string | null
): Promise<boolean> {
  const row = await updateRowById('community_posts', id, {
    admin_reply: reply,
    admin_reply_at: reply ? new Date().toISOString() : null,
  });
  return !!row;
}

export async function deleteCommunityPost(id: string): Promise<boolean> {
  return deleteRowById('community_posts', id);
}

export async function fetchAppReviews(): Promise<AppReview[]> {
  try {
    const res = await supabase
      .from('app_reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (res.error) {
      console.error('[db] fetch app_reviews failed:', res.error.message);
      return [];
    }
    return ((res.data as Row[] | null) || []).map(rowToAppReview);
  } catch {
    return [];
  }
}

export async function insertAppReview(input: {
  workshopId: string | null;
  authorName: string;
  shopName: string;
  countryId: string;
  rating: number;
  reviewText: string;
}): Promise<{ data: AppReview | null; error?: string }> {
  const result = await insertRowDetailed('app_reviews', {
    workshop_id: input.workshopId || null,
    author_name: input.authorName?.trim() || 'صاحب ورشة',
    shop_name: input.shopName?.trim() || 'ورشة',
    country_id: input.countryId || 'SA',
    rating: Math.min(5, Math.max(1, Math.round(input.rating || 5))),
    review_text: input.reviewText?.trim() || '',
    admin_reply: null,
    admin_reply_at: null,
  });
  return { data: result.data ? rowToAppReview(result.data) : null, error: result.error };
}

export async function saveAppReviewAdminReply(
  id: string,
  reply: string | null
): Promise<boolean> {
  const row = await updateRowById('app_reviews', id, {
    admin_reply: reply,
    admin_reply_at: reply ? new Date().toISOString() : null,
  });
  return !!row;
}

export async function deleteAppReview(id: string): Promise<boolean> {
  return deleteRowById('app_reviews', id);
}

// ---------------- tickets ----------------

export function rowToTicket(row: Row): RepairItem {
  const expectedCost = num(row.expected_cost ?? row.total_cost);
  const depositAmount = num(row.paid_amount ?? row.deposit_amount);
  let photos: string[] = [];
  if (Array.isArray(row.photos)) photos = (row.photos as unknown[]).map((p) => str(p)).filter(Boolean);
  else if (typeof row.photos === 'string' && row.photos) {
    try {
      const parsed = JSON.parse(row.photos);
      if (Array.isArray(parsed)) photos = parsed.map((p) => str(p)).filter(Boolean);
    } catch {
      photos = [];
    }
  }
  const createdAt = str(row.created_at);
  return {
    id: str(row.id),
    ticketNumber: str(row.ticket_number),
    customerName: str(row.customer_name),
    customerPhone: str(row.customer_phone),
    deviceBrand: str(row.device_brand),
    deviceModel: str(row.device_model),
    faultDescription: str(row.issue_description),
    expectedCost,
    sparePartsCost: num(row.parts_cost),
    technicianNotes: str(row.notes),
    status: (str(row.status) || 'قيد الفحص') as RepairStatus,
    createdAt,
    updatedAt: str(row.updated_at) || createdAt,
    deliveredAt: row.delivered_at ? str(row.delivered_at) : undefined,
    batteryLevel: row.battery_level ? str(row.battery_level) : undefined,
    imei: row.imei ? str(row.imei) : undefined,
    conditionChecklist: (row.condition_checklist as RepairItem['conditionChecklist']) || undefined,
    depositAmount,
    remainingAmount: row.remaining_amount !== null && row.remaining_amount !== undefined ? num(row.remaining_amount) : Math.max(0, expectedCost - depositAmount),
    devicePasscode: row.device_passcode ? str(row.device_passcode) : undefined,
    photos,
    warrantyPeriod: (row.warranty_period as RepairItem['warrantyPeriod']) || undefined,
    warrantyExpiryDate: row.warranty_expiry_date ? str(row.warranty_expiry_date).slice(0, 10) : undefined,
    technicianId: row.technician_id ? str(row.technician_id) : undefined,
  };
}

export function ticketToRow(
  ticket: RepairItem,
  workshopId: string,
  technicianName?: string
): Row {
  return stripUndefined({
    workshop_id: workshopId,
    ticket_number: ticket.ticketNumber,
    customer_name: ticket.customerName,
    customer_phone: ticket.customerPhone,
    device_brand: ticket.deviceBrand || '',
    device_model: ticket.deviceModel || '',
    device_passcode: ticket.devicePasscode || null,
    issue_description: ticket.faultDescription || '',
    expected_cost: ticket.expectedCost || 0,
    total_cost: ticket.expectedCost || 0,
    deposit_amount: ticket.depositAmount || 0,
    paid_amount: ticket.depositAmount || 0,
    remaining_amount: ticket.remainingAmount ?? Math.max(0, (ticket.expectedCost || 0) - (ticket.depositAmount || 0)),
    parts_cost: ticket.sparePartsCost || 0,
    notes: ticket.technicianNotes || '',
    technician_id: ticket.technicianId || null,
    technician_name: technicianName || '',
    status: ticket.status,
    battery_level: ticket.batteryLevel || null,
    imei: ticket.imei || null,
    condition_checklist: ticket.conditionChecklist || null,
    photos: ticket.photos || [],
    warranty_period: ticket.warrantyPeriod || null,
    warranty_expiry_date: ticket.warrantyExpiryDate ? ticket.warrantyExpiryDate.slice(0, 10) : null,
    delivered_at: ticket.deliveredAt || null,
    updated_at: new Date().toISOString(),
  });
}

export async function fetchTickets(workshopId: string): Promise<RepairItem[]> {
  const res = await supabase
    .from('tickets')
    .select('*')
    .eq('workshop_id', workshopId)
    .order('created_at', { ascending: false });
  if (res.error) {
    console.error('[db] fetchTickets failed:', res.error.message);
    return [];
  }
  return ((res.data as Row[]) || []).map(rowToTicket);
}

export async function insertTicket(
  ticket: RepairItem,
  workshopId: string,
  technicianName?: string
): Promise<RepairItem | null> {
  const row = await insertRow('tickets', ticketToRow(ticket, workshopId, technicianName));
  return row ? rowToTicket(row) : null;
}

export async function updateTicket(
  ticket: RepairItem,
  workshopId: string,
  technicianName?: string
): Promise<RepairItem | null> {
  const row = await updateRowById('tickets', ticket.id, ticketToRow(ticket, workshopId, technicianName));
  return row ? rowToTicket(row) : null;
}

export async function deleteTicket(id: string): Promise<boolean> {
  return deleteRowById('tickets', id);
}

// ---------------- public customer tracking ----------------

/**
 * Searches a ticket by ticket number (or phone / IMEI) without any login.
 * Prefers the ticket_tracking_view (never exposes parts_cost or notes);
 * falls back to a safe explicit column list on the tickets table.
 */
export async function searchPublicTickets(query: string): Promise<PublicTicketSearchResult> {
  const q = query.trim().replace(/^#/, '').replace(/[,()]/g, '');
  if (!q) return { tickets: [] };

  const orFilter = `ticket_number.eq.${q},customer_phone.eq.${q},imei.eq.${q}`;

  // 1) Public view (safe columns only).
  const viewRes = await supabase
    .from('ticket_tracking_view')
    .select('*')
    .or(orFilter)
    .order('created_at', { ascending: false })
    .limit(5);
  if (!viewRes.error && viewRes.data && viewRes.data.length > 0) {
    const rows = viewRes.data as Row[];
    const first = rows[0];
    return {
      tickets: rows.map((r) => ({ ...rowToTicket(r), sparePartsCost: 0, technicianNotes: '' })),
      shopName: first.shop_name ? str(first.shop_name) : undefined,
      shopPhone: first.shop_phone ? str(first.shop_phone) : undefined,
      shopAddress: first.shop_address ? str(first.shop_address) : undefined,
      countryId: first.shop_country ? str(first.shop_country) : undefined,
    };
  }

  // 2) Fallback: tickets table with an explicit safe column list (progressively
  //    trimmed if some column does not exist yet in the deployed schema).
  const safeCols = [
    'id', 'ticket_number', 'customer_name', 'customer_phone', 'device_brand', 'device_model',
    'issue_description', 'status', 'total_cost', 'expected_cost', 'paid_amount', 'deposit_amount',
    'remaining_amount', 'photos', 'imei', 'warranty_period', 'warranty_expiry_date', 'created_at',
  ];
  let cols = [...safeCols];
  for (let i = 0; i < 20; i++) {
    const res = await supabase
      .from('tickets')
      .select(cols.join(','))
      .or(orFilter)
      .order('created_at', { ascending: false })
      .limit(5);
    if (!res.error) {
      return { tickets: (((res.data as unknown) as Row[]) || []).map((r) => ({ ...rowToTicket(r), sparePartsCost: 0, technicianNotes: '' })) };
    }
    const col = extractMissingColumn(res.error);
    if (col && cols.includes(col)) {
      cols = cols.filter((c) => c !== col);
      continue;
    }
    console.error('[db] public ticket search failed:', res.error.message);
    return { tickets: [] };
  }
  return { tickets: [] };
}

// ---------------- inventory ----------------

export function rowToInventoryItem(row: Row): InventoryItem {
  return {
    id: str(row.id),
    partName: str(row.part_name),
    category: str(row.category),
    quantity: num(row.quantity),
    purchasePrice: num(row.purchase_price),
    sellingPrice: num(row.selling_price),
    minStock: num(row.min_stock),
  };
}

export async function fetchInventory(workshopId: string): Promise<InventoryItem[]> {
  const res = await supabase.from('inventory').select('*').eq('workshop_id', workshopId).order('created_at', { ascending: false });
  if (res.error) {
    console.error('[db] fetchInventory failed:', res.error.message);
    return [];
  }
  return ((res.data as Row[]) || []).map(rowToInventoryItem);
}

export async function insertInventoryItem(item: Omit<InventoryItem, 'id'>, workshopId: string): Promise<InventoryItem | null> {
  const row = await insertRow('inventory', {
    workshop_id: workshopId,
    part_name: item.partName,
    category: item.category,
    quantity: item.quantity,
    purchase_price: item.purchasePrice,
    selling_price: item.sellingPrice,
    min_stock: item.minStock,
  });
  return row ? rowToInventoryItem(row) : null;
}

export async function deleteInventoryItem(id: string): Promise<boolean> {
  return deleteRowById('inventory', id);
}

// ---------------- expenses ----------------

export function rowToExpense(row: Row): ExpenseItem {
  return {
    id: str(row.id),
    title: str(row.title),
    amount: num(row.amount),
    category: str(row.category),
    date: str(row.date).slice(0, 10),
  };
}

export async function fetchExpenses(workshopId: string): Promise<ExpenseItem[]> {
  const res = await supabase.from('expenses').select('*').eq('workshop_id', workshopId).order('created_at', { ascending: false });
  if (res.error) {
    console.error('[db] fetchExpenses failed:', res.error.message);
    return [];
  }
  return ((res.data as Row[]) || []).map(rowToExpense);
}

export async function insertExpense(expense: Omit<ExpenseItem, 'id'>, workshopId: string): Promise<ExpenseItem | null> {
  const row = await insertRow('expenses', {
    workshop_id: workshopId,
    title: expense.title,
    amount: expense.amount,
    category: expense.category,
    date: expense.date ? expense.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
  });
  return row ? rowToExpense(row) : null;
}

export async function deleteExpense(id: string): Promise<boolean> {
  return deleteRowById('expenses', id);
}

// ---------------- suppliers ----------------

export function rowToSupplier(row: Row): Supplier {
  const purchaseAmount = num(row.purchase_amount);
  const paidAmount = num(row.paid_amount);
  return {
    id: str(row.id),
    name: str(row.name),
    phone: str(row.phone),
    purchaseAmount,
    paidAmount,
    remainingAmount: row.remaining_amount !== null && row.remaining_amount !== undefined ? num(row.remaining_amount) : Math.max(0, purchaseAmount - paidAmount),
  };
}

export async function fetchSuppliers(workshopId: string): Promise<Supplier[]> {
  const res = await supabase.from('suppliers').select('*').eq('workshop_id', workshopId).order('created_at', { ascending: true });
  if (res.error) {
    console.error('[db] fetchSuppliers failed:', res.error.message);
    return [];
  }
  return ((res.data as Row[]) || []).map(rowToSupplier);
}

export async function insertSupplier(supplier: Omit<Supplier, 'id'>, workshopId: string): Promise<Supplier | null> {
  const row = await insertRow('suppliers', {
    workshop_id: workshopId,
    name: supplier.name,
    phone: supplier.phone,
    purchase_amount: supplier.purchaseAmount || 0,
    paid_amount: supplier.paidAmount || 0,
    remaining_amount: supplier.remainingAmount || 0,
  });
  return row ? rowToSupplier(row) : null;
}

export async function updateSupplier(supplier: Supplier): Promise<boolean> {
  const row = await updateRowById('suppliers', supplier.id, {
    name: supplier.name,
    phone: supplier.phone,
    purchase_amount: supplier.purchaseAmount,
    paid_amount: supplier.paidAmount,
    remaining_amount: supplier.remainingAmount,
  });
  return !!row;
}

export async function deleteSupplier(id: string): Promise<boolean> {
  return deleteRowById('suppliers', id);
}

// ---------------- technicians ----------------

export function rowToTechnician(row: Row): Technician {
  return {
    id: str(row.id),
    name: str(row.name),
    commissionPercent: num(row.commission_percent),
  };
}

export async function fetchTechnicians(workshopId: string): Promise<Technician[]> {
  const res = await supabase.from('technicians').select('*').eq('workshop_id', workshopId).order('created_at', { ascending: true });
  if (res.error) {
    console.error('[db] fetchTechnicians failed:', res.error.message);
    return [];
  }
  return ((res.data as Row[]) || []).map(rowToTechnician);
}

export async function insertTechnician(tech: Omit<Technician, 'id'>, workshopId: string): Promise<Technician | null> {
  const row = await insertRow('technicians', {
    workshop_id: workshopId,
    name: tech.name,
    commission_percent: tech.commissionPercent,
  });
  return row ? rowToTechnician(row) : null;
}

export async function deleteTechnician(id: string): Promise<boolean> {
  return deleteRowById('technicians', id);
}

// ---------------- shop settings ----------------

export function rowToShopSettings(row: Row, base: ShopSettings): ShopSettings {
  return {
    ...base,
    shopName: str(row.shop_name) || base.shopName,
    shopPhone: str(row.shop_phone) || base.shopPhone,
    shopAddress: str(row.shop_address) || base.shopAddress,
    taxNumber: row.tax_number ? str(row.tax_number) : base.taxNumber,
    receiptNote: str(row.receipt_note) || base.receiptNote,
    countryId: str(row.country_id) || base.countryId,
    language: str(row.language) === 'en' ? 'en' : base.language === 'en' ? 'en' : 'ar',
    themePreset: str(row.theme_preset) || base.themePreset,
    customBackground: str(row.custom_background) || base.customBackground,
    customAccent: str(row.custom_accent) || base.customAccent,
    weatherCity: str(row.weather_city) || base.weatherCity,
  };
}

export async function fetchShopSettingsRow(workshopId: string): Promise<Row | null> {
  const res = await supabase.from('shop_settings').select('*').eq('workshop_id', workshopId).maybeSingle();
  if (res.error) {
    console.error('[db] fetchShopSettingsRow failed:', res.error.message);
    return null;
  }
  return (res.data as Row) || null;
}

export interface SaveSettingsResult {
  ok: boolean;
  error?: string;
}

export async function saveShopSettingsRow(
  workshopId: string,
  settings: ShopSettings
): Promise<SaveSettingsResult> {
  const country = getCountry(settings.countryId || 'SA');

  const upserted = await upsertRowDetailed(
    'shop_settings',
    {
      workshop_id: workshopId,
      shop_name: settings.shopName || '',
      shop_phone: settings.shopPhone || '',
      shop_address: settings.shopAddress || '',
      tax_number: settings.taxNumber || null,
      receipt_note: settings.receiptNote || '',
      country_id: settings.countryId || 'SA',
      language: settings.language || 'ar',
      theme_preset: settings.themePreset || null,
      custom_background: settings.customBackground || null,
      custom_accent: settings.customAccent || null,
      weather_city: settings.weatherCity || null,
      updated_at: new Date().toISOString(),
    },
    'workshop_id'
  );
  if (upserted.error) return { ok: false, error: upserted.error };

  const whatsappDigits = (settings.shopPhone || '').replace(/[^0-9]/g, '');
  const synced = await updateRowDetailed('workshops', workshopId, {
    shop_name: settings.shopName || '',
    workshop_name: settings.shopName || '',
    phone: settings.shopPhone || '',
    whatsapp: whatsappDigits,
    whatsapp_code: country.phoneCode,
    country: settings.countryId || 'SA',
    currency: country.currencyCode,
  });
  if (synced.error) return { ok: false, error: synced.error };

  return { ok: true };
}
