'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { BellRing, MessagesSquare, ShieldCheck, Star } from 'lucide-react';
import { supabase } from './supabase';
import {
  AppReview,
  CommunityPost,
  COMMUNITY_UPDATED_EVENT,
  fetchAppReviews,
  fetchCommunityPosts,
  rowToAppReview,
  rowToCommunityPost,
} from './db';

export const COMMUNITY_LAST_SEEN_KEY = 'workshop_manager_community_last_seen_v1';
const ALERTS_ENABLED_KEY = 'workshop_manager_alerts_enabled_v1';
const NOTIFICATION_ICON = '/workshop-manager-icon-192.png';

export type GlobalNotificationKind = 'post' | 'review' | 'admin-reply-post' | 'admin-reply-review';

export interface GlobalNotificationItem {
  id: string;
  kind: GlobalNotificationKind;
  targetKind: 'posts' | 'reviews';
  targetId: string;
  workshopId: string | null;
  shopName: string;
  authorName: string;
  title: string;
  body: string;
  createdAt: string;
  createdAtMs: number;
  isUnread: boolean;
}

export interface CommunityFocusTarget {
  targetKind: 'posts' | 'reviews';
  targetId: string;
  nonce: number;
}

interface UseGlobalNotificationsOptions {
  userKey: string | null;
  myWorkshopId: string | null;
  isSuperAdmin: boolean;
  isCommunityActive: boolean;
  onNavigate: (item: GlobalNotificationItem) => void;
}

function loadLastSeen(): number {
  try {
    const raw = localStorage.getItem(COMMUNITY_LAST_SEEN_KEY);
    const parsed = raw ? Date.parse(raw) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function loadAlertsEnabled(): boolean {
  try {
    return localStorage.getItem(ALERTS_ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

function truncate(text: string, max = 140): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

function snippetOfPost(post: CommunityPost): string {
  return truncate(post.content) || 'مشاركة جديدة من مجتمع الورش';
}

function snippetOfReview(review: AppReview): string {
  return truncate(review.reviewText) || `تقييم ${review.rating} من 5 بدون تعليق مكتوب`;
}

function postItem(post: CommunityPost): GlobalNotificationItem {
  return {
    id: `post-${post.id}`,
    kind: 'post',
    targetKind: 'posts',
    targetId: post.id,
    workshopId: post.workshopId,
    shopName: post.shopName || 'ورشة',
    authorName: post.authorName || 'صاحب ورشة',
    title: 'مشاركة جديدة في مجتمع الورش',
    body: `${post.shopName || 'ورشة'}: ${snippetOfPost(post)}`,
    createdAt: post.createdAt,
    createdAtMs: Date.parse(post.createdAt) || 0,
    isUnread: false,
  };
}

function postReplyItem(post: CommunityPost): GlobalNotificationItem {
  return {
    id: `admin-reply-post-${post.id}-${post.adminReplyAt || ''}`,
    kind: 'admin-reply-post',
    targetKind: 'posts',
    targetId: post.id,
    workshopId: post.workshopId,
    shopName: post.shopName || 'ورشة',
    authorName: post.authorName || 'صاحب ورشة',
    title: 'رد جديد من إدارة المنصة',
    body: `رد الإدارة على مشاركة ${post.shopName || 'ورشتك'}: ${truncate(post.adminReply || '')}`,
    createdAt: post.adminReplyAt || post.createdAt,
    createdAtMs: Date.parse(post.adminReplyAt || '') || 0,
    isUnread: false,
  };
}

function reviewItem(review: AppReview): GlobalNotificationItem {
  return {
    id: `review-${review.id}`,
    kind: 'review',
    targetKind: 'reviews',
    targetId: review.id,
    workshopId: review.workshopId,
    shopName: review.shopName || 'ورشة',
    authorName: review.authorName || 'صاحب ورشة',
    title: 'تقييم جديد لتطبيق مدير الورشة',
    body: `${review.shopName || 'ورشة'} قيّم التطبيق ${review.rating} من 5: ${snippetOfReview(review)}`,
    createdAt: review.createdAt,
    createdAtMs: Date.parse(review.createdAt) || 0,
    isUnread: false,
  };
}

function reviewReplyItem(review: AppReview): GlobalNotificationItem {
  return {
    id: `admin-reply-review-${review.id}-${review.adminReplyAt || ''}`,
    kind: 'admin-reply-review',
    targetKind: 'reviews',
    targetId: review.id,
    workshopId: review.workshopId,
    shopName: review.shopName || 'ورشة',
    authorName: review.authorName || 'صاحب ورشة',
    title: 'رد جديد من إدارة المنصة',
    body: `رد الإدارة على تقييم ${review.shopName || 'ورشتك'}: ${truncate(review.adminReply || '')}`,
    createdAt: review.adminReplyAt || review.createdAt,
    createdAtMs: Date.parse(review.adminReplyAt || '') || 0,
    isUnread: false,
  };
}

function buildItems(posts: CommunityPost[], reviews: AppReview[]): GlobalNotificationItem[] {
  const items: GlobalNotificationItem[] = [];
  posts.slice(0, 30).forEach((post) => {
    items.push(postItem(post));
    if (post.adminReply && post.adminReplyAt) items.push(postReplyItem(post));
  });
  reviews.slice(0, 30).forEach((review) => {
    items.push(reviewItem(review));
    if (review.adminReply && review.adminReplyAt) items.push(reviewReplyItem(review));
  });
  return items.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 40);
}

let sharedAudioContext: AudioContext | null = null;

export function unlockNotificationAudio(): void {
  try {
    if (!sharedAudioContext) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      sharedAudioContext = new AudioCtor();
    }
    if (sharedAudioContext.state === 'suspended') void sharedAudioContext.resume();
  } catch {
    // audio unavailable - ignore
  }
}

export function playNotificationSound(): void {
  try {
    unlockNotificationAudio();
    const ctx = sharedAudioContext;
    if (!ctx || ctx.state !== 'running') return;
    const notes: Array<{ freq: number; start: number; duration: number }> = [
      { freq: 880, start: 0, duration: 0.2 },
      { freq: 1318.5, start: 0.17, duration: 0.32 },
    ];
    notes.forEach(({ freq, start, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + start;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.24, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + duration + 0.05);
    });
  } catch {
    // audio unavailable - ignore
  }
}

export const OPEN_NOTIFICATION_MESSAGE = 'workshop-manager-open-notification';

function minimalNotification(
  targetKind: string,
  targetId: string,
  itemId?: string
): GlobalNotificationItem | null {
  if ((targetKind !== 'posts' && targetKind !== 'reviews') || !targetId) return null;
  const now = new Date().toISOString();
  return {
    id: itemId || `sw-${targetKind}-${targetId}`,
    kind: targetKind === 'posts' ? 'post' : 'review',
    targetKind,
    targetId,
    workshopId: null,
    shopName: 'ورشة',
    authorName: '',
    title: 'إشعار جديد',
    body: '',
    createdAt: now,
    createdAtMs: Date.now(),
    isUnread: true,
  };
}

async function showSystemNotification(
  title: string,
  body: string,
  tag: string,
  data: Record<string, unknown>,
  onFallbackClick?: () => void
): Promise<void> {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const options: NotificationOptions & { vibrate: number[] } = {
      body,
      icon: NOTIFICATION_ICON,
      badge: NOTIFICATION_ICON,
      tag,
      dir: 'rtl',
      lang: 'ar',
      silent: false,
      vibrate: [200, 100, 200],
      data,
    };
    if ('serviceWorker' in navigator) {
      try {
        const shown = await Promise.race([
          navigator.serviceWorker.ready
            .then((reg) => reg.showNotification(title, options))
            .then(() => true)
            .catch(() => false),
          new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 3000)),
        ]);
        if (shown) return;
      } catch {
        // fall through to the page-level Notification fallback
      }
    }
    const fallbackNotification = new Notification(title, options);
    if (onFallbackClick) {
      fallbackNotification.onclick = () => {
        fallbackNotification.close();
        onFallbackClick();
      };
    }
  } catch {
    // system notifications unavailable - ignore
  }
}

export function useGlobalNotifications({
  userKey,
  myWorkshopId,
  isSuperAdmin,
  isCommunityActive,
  onNavigate,
}: UseGlobalNotificationsOptions) {
  const [items, setItems] = useState<GlobalNotificationItem[]>([]);
  const [lastSeen, setLastSeen] = useState<number>(() => (typeof window !== 'undefined' ? loadLastSeen() : 0));
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined' ? loadAlertsEnabled() : false
  );

  const myWorkshopIdRef = useRef(myWorkshopId);
  const isSuperAdminRef = useRef(isSuperAdmin);
  const communityActiveRef = useRef(isCommunityActive);
  const onNavigateRef = useRef(onNavigate);
  const alertsEnabledRef = useRef(alertsEnabled);
  const permissionRef = useRef(permission);
  const itemsRef = useRef(items);

  useEffect(() => { myWorkshopIdRef.current = myWorkshopId; }, [myWorkshopId]);
  useEffect(() => { isSuperAdminRef.current = isSuperAdmin; }, [isSuperAdmin]);
  useEffect(() => { communityActiveRef.current = isCommunityActive; }, [isCommunityActive]);
  useEffect(() => { onNavigateRef.current = onNavigate; }, [onNavigate]);
  useEffect(() => { alertsEnabledRef.current = alertsEnabled; }, [alertsEnabled]);
  useEffect(() => { permissionRef.current = permission; }, [permission]);
  useEffect(() => { itemsRef.current = items; }, [items]);

  const computeUnread = useCallback((item: GlobalNotificationItem): boolean => {
    if (item.createdAtMs <= 0) return false;
    if (item.kind === 'admin-reply-post' || item.kind === 'admin-reply-review') {
      if (isSuperAdmin) return false;
      return !!myWorkshopId && item.workshopId === myWorkshopId && item.createdAtMs > lastSeen;
    }
    if (myWorkshopId && item.workshopId === myWorkshopId) return false;
    return item.createdAtMs > lastSeen;
  }, [lastSeen, myWorkshopId, isSuperAdmin]);

  const notifications = useMemo(
    () => items.map((item) => ({ ...item, isUnread: computeUnread(item) })),
    [items, computeUnread]
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.isUnread).length,
    [notifications]
  );

  const markAllRead = useCallback(() => {
    const now = Date.now();
    setLastSeen(now);
    try { localStorage.setItem(COMMUNITY_LAST_SEEN_KEY, new Date(now).toISOString()); } catch { /* ignore */ }
  }, []);

  const refreshNotifications = useCallback(async () => {
    const [posts, reviews] = await Promise.all([fetchCommunityPosts(), fetchAppReviews()]);
    setItems(buildItems(posts, reviews));
  }, []);

  useEffect(() => {
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type?: string; itemId?: string; targetKind?: string; targetId?: string }
        | undefined;
      if (!data || data.type !== OPEN_NOTIFICATION_MESSAGE) return;
      const targetKind = data.targetKind || '';
      const targetId = data.targetId || '';
      const existing = data.itemId
        ? itemsRef.current.find((item) => item.id === data.itemId)
        : undefined;
      const item = existing || minimalNotification(targetKind, targetId, data.itemId);
      if (!item) return;
      markAllRead();
      onNavigateRef.current(item);
    };
    window.addEventListener('message', handleServiceWorkerMessage);
    return () => window.removeEventListener('message', handleServiceWorkerMessage);
  }, [markAllRead]);

  useEffect(() => {
    if (!userKey) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const rawTarget = params.get('communityTarget');
      if (!rawTarget) return;
      const separatorIndex = rawTarget.indexOf(':');
      if (separatorIndex <= 0) return;
      const targetKind = rawTarget.slice(0, separatorIndex);
      const targetId = rawTarget.slice(separatorIndex + 1);
      const item = minimalNotification(targetKind, targetId);
      if (!item) return;
      params.delete('communityTarget');
      const queryString = params.toString();
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${queryString ? `?${queryString}` : ''}${window.location.hash}`
      );
      markAllRead();
      onNavigateRef.current(item);
    } catch {
      // deep link unavailable - ignore
    }
  }, [userKey, markAllRead]);

  useEffect(() => {
    if (!userKey) return;
    let cancelled = false;
    void (async () => {
      const [posts, reviews] = await Promise.all([fetchCommunityPosts(), fetchAppReviews()]);
      if (!cancelled) setItems(buildItems(posts, reviews));
    })();
    return () => { cancelled = true; };
  }, [userKey]);

  const showBrowserNotification = useCallback((item: GlobalNotificationItem) => {
    void showSystemNotification(
      item.title,
      item.body,
      item.id,
      {
        type: OPEN_NOTIFICATION_MESSAGE,
        itemId: item.id,
        targetKind: item.targetKind,
        targetId: item.targetId,
      },
      () => {
        window.focus();
        markAllRead();
        onNavigateRef.current(item);
      }
    );
  }, [markAllRead]);

  const announceNewItem = useCallback((item: GlobalNotificationItem) => {
    setItems((prev) => {
      if (prev.some((existing) => existing.id === item.id)) return prev;
      return [item, ...prev].sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 40);
    });
    try { window.dispatchEvent(new CustomEvent(COMMUNITY_UPDATED_EVENT)); } catch { /* ignore */ }
    if (communityActiveRef.current) {
      markAllRead();
      return;
    }
    if (alertsEnabledRef.current || permissionRef.current === 'granted') playNotificationSound();
    showBrowserNotification(item);
    toast.custom(
      (toastId) => (
        <button
          type="button"
          onClick={() => {
            markAllRead();
            onNavigateRef.current(item);
            toast.dismiss(toastId);
          }}
          className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-right shadow-2xl"
        >
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
            item.kind === 'review'
              ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/50'
              : item.kind.startsWith('admin-reply')
                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50'
                : 'bg-primary/10 text-primary'
          }`}>
            {item.kind === 'post' ? (
              <MessagesSquare className="h-5 w-5" />
            ) : item.kind === 'review' ? (
              <Star className="h-5 w-5" fill="currentColor" />
            ) : item.kind.startsWith('admin-reply') ? (
              <ShieldCheck className="h-5 w-5" />
            ) : (
              <BellRing className="h-5 w-5" />
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-black leading-snug text-foreground">{item.title}</span>
            <span className="block truncate text-xs leading-snug text-muted-foreground">{item.body}</span>
          </span>
          <span className="shrink-0 text-xs font-black text-primary">عرض</span>
        </button>
      ),
      { duration: 7000 }
    );
  }, [markAllRead, showBrowserNotification]);

  useEffect(() => {
    if (!userKey) return;
    const isMine = (workshopId: string | null) =>
      !!workshopId && !!myWorkshopIdRef.current && workshopId === myWorkshopIdRef.current;

    const handleInsert = (kind: 'post' | 'review', row: Record<string, unknown>) => {
      const item = kind === 'post' ? postItem(rowToCommunityPost(row)) : reviewItem(rowToAppReview(row));
      if (isMine(item.workshopId)) {
        setItems((prev) => (prev.some((p) => p.id === item.id) ? prev : [item, ...prev].slice(0, 40)));
        try { window.dispatchEvent(new CustomEvent(COMMUNITY_UPDATED_EVENT)); } catch { /* ignore */ }
        if (communityActiveRef.current) markAllRead();
        return;
      }
      announceNewItem(item);
    };

    const handleUpdate = (kind: 'post' | 'review', row: Record<string, unknown>) => {
      const isPost = kind === 'post';
      const item = isPost ? postReplyItem(rowToCommunityPost(row)) : reviewReplyItem(rowToAppReview(row));
      const replyText = isPost ? (rowToCommunityPost(row).adminReply || '') : (rowToAppReview(row).adminReply || '');
      if (!replyText.trim() || item.createdAtMs <= 0) {
        try { window.dispatchEvent(new CustomEvent(COMMUNITY_UPDATED_EVENT)); } catch { /* ignore */ }
        return;
      }
      if (itemsRef.current.some((existing) => existing.id === item.id)) return;
      const shouldNotify =
        !isSuperAdminRef.current && isMine(item.workshopId);
      if (shouldNotify) {
        announceNewItem(item);
      } else {
        setItems((prev) =>
          prev.some((p) => p.id === item.id) ? prev : [item, ...prev].sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 40)
        );
        try { window.dispatchEvent(new CustomEvent(COMMUNITY_UPDATED_EVENT)); } catch { /* ignore */ }
      }
    };

    const channel = supabase
      .channel('workshop-manager-global-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_posts' },
        (payload) => handleInsert('post', payload.new as Record<string, unknown>))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'app_reviews' },
        (payload) => handleInsert('review', payload.new as Record<string, unknown>))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'community_posts' },
        (payload) => handleUpdate('post', payload.new as Record<string, unknown>))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'app_reviews' },
        (payload) => handleUpdate('review', payload.new as Record<string, unknown>))
      .subscribe();

    return () => { void supabase.removeChannel(channel); };
  }, [userKey, announceNewItem, markAllRead]);

  const enableAlerts = useCallback(async (): Promise<NotificationPermission | 'unsupported'> => {
    unlockNotificationAudio();
    if (!('Notification' in window)) {
      setPermission('unsupported');
      setAlertsEnabled(true);
      try { localStorage.setItem(ALERTS_ENABLED_KEY, '1'); } catch { /* ignore */ }
      playNotificationSound();
      return 'unsupported';
    }
    let result = Notification.permission;
    if (result === 'default') {
      try { result = await Notification.requestPermission(); } catch { result = Notification.permission; }
    }
    setPermission(result);
    if (result === 'granted') {
      setAlertsEnabled(true);
      try { localStorage.setItem(ALERTS_ENABLED_KEY, '1'); } catch { /* ignore */ }
      playNotificationSound();
      void showSystemNotification(
        'مدير الورشة — الإشعارات مفعّلة',
        'ستصلك هنا تنبيهات مجتمع الورش والتقييمات وردود الإدارة فور وصولها، مع صوت تنبيه لطيف.',
        'workshop-manager-alerts-enabled',
        {}
      );
    }
    return result;
  }, []);

  return {
    notifications,
    unreadCount,
    permission,
    alertsEnabled,
    markAllRead,
    refreshNotifications,
    enableAlerts,
  };
}
