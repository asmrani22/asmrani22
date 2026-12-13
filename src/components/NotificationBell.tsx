'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bell, BellRing, Check, CheckCheck, MessagesSquare, ShieldCheck, Star } from 'lucide-react';
import { toast } from 'sonner';
import { GlobalNotificationItem } from '@/lib/useGlobalNotifications';

interface NotificationBellProps {
  notifications: GlobalNotificationItem[];
  unreadCount: number;
  permission: NotificationPermission | 'unsupported';
  alertsEnabled: boolean;
  onSelect: (item: GlobalNotificationItem) => void;
  onEnableAlerts: () => Promise<NotificationPermission | 'unsupported'>;
  onMarkAllRead: () => void;
  onOpen?: () => void;
}

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function notificationIcon(item: GlobalNotificationItem) {
  if (item.kind === 'review') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950/50">
        <Star className="h-5 w-5" fill="currentColor" />
      </span>
    );
  }
  if (item.kind.startsWith('admin-reply')) {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50">
        <ShieldCheck className="h-5 w-5" />
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
      <MessagesSquare className="h-5 w-5" />
    </span>
  );
}

export default function NotificationBell({
  notifications,
  unreadCount,
  permission,
  alertsEnabled,
  onSelect,
  onEnableAlerts,
  onMarkAllRead,
  onOpen,
}: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [enabling, setEnabling] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      if (!prev) onOpen?.();
      return !prev;
    });
  };

  const handleSelect = (item: GlobalNotificationItem) => {
    setOpen(false);
    onSelect(item);
  };

  const handleEnableAlerts = async () => {
    setEnabling(true);
    try {
      const result = await onEnableAlerts();
      if (result === 'granted') {
        toast.success('تم تفعيل إشعارات الهاتف والصوت بنجاح');
      } else if (result === 'unsupported') {
        toast.info('إشعارات الهاتف غير مدعومة في هذا المتصفح — تم تفعيل صوت التنبيه فقط');
      } else if (result === 'denied') {
        toast.error('تم رفض إذن إشعارات الهاتف. فعّلها من إعدادات المتصفح لتصلك التنبيهات على شريط إشعارات الهاتف');
      } else {
        toast.info('لم يتم منح إذن إشعارات الهاتف بعد');
      }
    } finally {
      setEnabling(false);
    }
  };

  const isGranted = permission === 'granted';
  const enableButtonLabel = isGranted
    ? 'إشعارات الهاتف والصوت مفعّلة'
    : 'تفعيل إشعارات الهاتف والصوت';

  return (
    <div ref={wrapperRef} className="relative" dir="rtl">
      <button
        type="button"
        onClick={handleToggle}
        title="الإشعارات"
        aria-label={unreadCount > 0 ? `الإشعارات — ${unreadCount} غير مقروءة` : 'الإشعارات'}
        aria-haspopup="true"
        aria-expanded={open}
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition-all ${
          open
            ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
            : 'bg-muted text-foreground hover:bg-muted/80'
        }`}
      >
        <Bell className={`h-5 w-5 ${unreadCount > 0 && !open ? 'animate-[bell-swing_1.2s_ease-in-out_infinite]' : ''}`} />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black leading-none text-white shadow-sm shadow-rose-600/50 ring-2 ring-card">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 top-full z-50 mt-2 flex max-h-[min(72dvh,560px)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
          <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-3">
            <BellRing className="h-5 w-5 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-black text-foreground">الإشعارات</p>
              <p className="truncate text-[11px] text-muted-foreground">
                {unreadCount > 0
                  ? `لديك ${unreadCount} إشعارات غير مقروءة`
                  : 'آخر التنبيهات من مجتمع الورش والتقييمات'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-muted/60 px-2 py-1.5 text-[11px] font-bold text-muted-foreground transition-all hover:text-foreground"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                تحديد الكل كمقروء
              </button>
            )}
          </div>

          <div className="shrink-0 border-b border-border bg-muted/30 px-4 py-3">
            <button
              type="button"
              onClick={() => void handleEnableAlerts()}
              disabled={enabling || isGranted}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-black shadow transition-all active:scale-[0.99] disabled:cursor-default ${
                isGranted
                  ? 'bg-emerald-600 text-white shadow-emerald-600/25'
                  : 'bg-primary text-primary-foreground shadow-primary/25 hover:opacity-95 disabled:opacity-60'
              }`}
            >
              {isGranted ? <Check className="h-4 w-4" /> : <BellRing className="h-4 w-4" />}
              {enabling ? 'جارٍ التفعيل…' : enableButtonLabel}
            </button>
            {permission === 'denied' && (
              <p className="mt-2 text-center text-[11px] leading-relaxed text-rose-600 dark:text-rose-400">
                إذن إشعارات الهاتف محظور حالياً — فعّله من إعدادات المتصفح ثم أعد الضغط هنا.
              </p>
            )}
            {permission === 'unsupported' && (
              <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
                متصفحك لا يدعم إشعارات الهاتف — ثبّت التطبيق على شاشة الهاتف الرئيسية لتفعيلها.
              </p>
            )}
            {alertsEnabled && !isGranted && permission !== 'unsupported' && permission !== 'denied' && (
              <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
                صوت التنبيه مفعّل — فعّل إذن الهاتف لتصلك الإشعارات أيضاً على شريط إشعارات الهاتف.
              </p>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="space-y-2 px-4 py-10 text-center">
                <Bell className="mx-auto h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm font-black text-foreground">لا توجد إشعارات بعد</p>
                <p className="mx-auto max-w-[260px] text-xs leading-relaxed text-muted-foreground">
                  ستظهر هنا فوراً أي مشاركة جديدة في مجتمع الورش، أو تقييم جديد، أو رد من الإدارة.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-right transition-all hover:bg-muted/60 ${
                      item.isUnread ? 'bg-primary/[0.04]' : ''
                    }`}
                  >
                    {notificationIcon(item)}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-black text-foreground">{item.title}</span>
                        {item.isUnread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-rose-600 shadow-sm shadow-rose-600/50" />
                        )}
                      </span>
                      <span className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {item.body}
                      </span>
                      <span className="mt-1 block text-[10px] text-muted-foreground/80">
                        {formatNotificationTime(item.createdAt)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
