'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Building2,
  Hourglass,
  CheckCircle2,
  AlertTriangle,
  Search,
  Ban,
  PlayCircle,
  CalendarClock,
  Save,
  Eye,
  EyeOff,
  KeyRound,
  User,
  Mail,
  MessageCircle,
  RefreshCw,
  Loader2,
  X,
  Copyright,
  Link2,
} from 'lucide-react';
import { toast } from 'sonner';
import { getCountry, normalizePhoneForWhatsApp } from '@/lib/countries';
import {
  SUBSCRIPTION_PLANS,
  SubscriptionPlan,
  SuperAdminProfile,
  WorkshopAccount,
  addDaysISO,
  isSubscriptionExpired,
  DEFAULT_COPYRIGHT_NAME,
  normalizeCopyrightLink,
} from '@/lib/platform';

interface SuperAdminPanelProps {
  workshops: WorkshopAccount[];
  onUpdateWorkshops: (next: WorkshopAccount[]) => void;
  superAdminProfile: SuperAdminProfile;
  onSaveSuperAdminProfile: (profile: SuperAdminProfile) => void | Promise<boolean>;
  /** Supabase mode: verifies the current password against Supabase Auth instead of local storage. */
  verifyCurrentPassword?: (password: string) => Promise<boolean>;
  /** Executes a direct supabase.from('workshops').update(...) for one workshop. */
  onWorkshopUpdate?: (id: string, patch: Partial<WorkshopAccount>) => Promise<boolean>;
  /** Refetches the latest workshop accounts from Supabase. */
  onRefreshWorkshops?: () => Promise<void>;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function remainingDays(iso: string | null): number | null {
  if (!iso) return null;
  const diff = Math.ceil((new Date(iso).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
}

type StatCategory = 'total' | 'pending' | 'active' | 'inactive';

const CATEGORY_META: Record<StatCategory, { title: string; desc: string }> = {
  total: { title: 'إجمالي الورش المسجلة', desc: 'جميع الورش المسجلة في المنصة بكل الحالات.' },
  pending: { title: 'الورش قيد المراجعة', desc: 'ورش بانتظار موافقة وتفعيل الإدارة العامة — فعّلها من هنا مباشرة.' },
  active: { title: 'الاشتراكات النشطة', desc: 'الورش ذات الاشتراكات السارية حالياً وتواريخ انتهائها.' },
  inactive: { title: 'منتهية / موقوفة', desc: 'ورش انتهى اشتراكها أو موقوفة من الإدارة — فعّلها أو جدّد اشتراكها من هنا.' },
};

export default function SuperAdminPanel({ workshops, onUpdateWorkshops, superAdminProfile, onSaveSuperAdminProfile, verifyCurrentPassword, onWorkshopUpdate, onRefreshWorkshops }: SuperAdminPanelProps) {
  const [search, setSearch] = useState('');
  const [actingId, setActingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [categoryModal, setCategoryModal] = useState<StatCategory | null>(null);

  // Close the category modal with Escape and lock body scroll while it is open.
  useEffect(() => {
    if (!categoryModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCategoryModal(null);
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [categoryModal]);

  // Super admin profile & security form state
  const [profileName, setProfileName] = useState(superAdminProfile.name);
  const [profileEmail, setProfileEmail] = useState(superAdminProfile.email);
  const [supportPhone, setSupportPhone] = useState(superAdminProfile.supportPhone);
  const [copyrightName, setCopyrightName] = useState(
    superAdminProfile.copyrightName?.trim() ? superAdminProfile.copyrightName : DEFAULT_COPYRIGHT_NAME
  );
  const [copyrightLink, setCopyrightLink] = useState(superAdminProfile.copyrightLink || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setProfileName(superAdminProfile.name);
    setProfileEmail(superAdminProfile.email);
    setSupportPhone(superAdminProfile.supportPhone);
    setCopyrightName(
      superAdminProfile.copyrightName?.trim() ? superAdminProfile.copyrightName : DEFAULT_COPYRIGHT_NAME
    );
    setCopyrightLink(superAdminProfile.copyrightLink || '');
  }, [superAdminProfile]);

  const handleSaveProfile = async () => {
    const name = profileName.trim();
    const email = profileEmail.trim().toLowerCase();
    const phone = supportPhone.trim();
    const phoneDigits = phone.replace(/[^0-9]/g, '');

    if (!name) {
      toast.error('يرجى إدخال الاسم المعروض للإدارة');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast.error('يرجى إدخال بريد إلكتروني صحيح لتسجيل دخول المدير العام');
      return;
    }
    if (phoneDigits.length < 9) {
      toast.error('يرجى إدخال رقم واتساب الإدارة صحيح مع مفتاح الدولة (9 أرقام على الأقل)');
      return;
    }
    const copyrightOwnerName = copyrightName.trim();
    if (!copyrightOwnerName) {
      toast.error('يرجى إدخال اسم صاحب الحقوق / المطور');
      return;
    }
    const copyrightOwnerLink = normalizeCopyrightLink(copyrightLink);
    if (email !== superAdminProfile.email && workshops.some((w) => w.email.trim().toLowerCase() === email)) {
      toast.error('هذا البريد الإلكتروني مستخدم مسبقاً من قبل إحدى الورش المسجلة');
      return;
    }

    const wantsPasswordChange = currentPassword.length > 0 || newPassword.length > 0 || confirmPassword.length > 0;
    let nextPassword = superAdminProfile.password;
    if (wantsPasswordChange) {
      if (!currentPassword || !newPassword || !confirmPassword) {
        toast.error('يرجى ملء جميع حقول تغيير كلمة المرور (الحالية، الجديدة، والتأكيد)');
        return;
      }
      const currentOk = verifyCurrentPassword
        ? await verifyCurrentPassword(currentPassword)
        : currentPassword === superAdminProfile.password;
      if (!currentOk) {
        toast.error('كلمة المرور الحالية غير صحيحة');
        return;
      }
      if (newPassword.length < 6) {
        toast.error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
        return;
      }
      if (newPassword !== confirmPassword) {
        toast.error('تأكيد كلمة المرور الجديدة غير مطابق لها');
        return;
      }
      if (newPassword === currentPassword) {
        toast.error('كلمة المرور الجديدة يجب أن تختلف عن الحالية');
        return;
      }
      nextPassword = newPassword;
    }

    setSavingProfile(true);
    try {
      const saved = await onSaveSuperAdminProfile({
        name,
        email,
        supportPhone: phone,
        password: nextPassword,
        copyrightName: copyrightOwnerName,
        copyrightLink: copyrightOwnerLink,
      });
      if (saved === false) return;
    } finally {
      setSavingProfile(false);
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    toast.success('تم تحديث بيانات الإدارة وكلمة المرور بنجاح');
  };

  const stats = useMemo(() => {
    const pending = workshops.filter((w) => w.status === 'pending').length;
    const active = workshops.filter((w) => w.status === 'active' && !isSubscriptionExpired(w)).length;
    const expired = workshops.filter((w) => w.status === 'active' && isSubscriptionExpired(w)).length;
    const suspended = workshops.filter((w) => w.status === 'suspended').length;
    return { total: workshops.length, pending, active, expired, suspended };
  }, [workshops]);

  // Main list at the bottom of the page: ACTIVE workshops only (current subscribers
  // and their expiry dates). Other categories are reached via the clickable stat cards.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...workshops]
      .filter((w) => w.status === 'active')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (!q) return sorted;
    return sorted.filter(
      (w) =>
        w.shopName.toLowerCase().includes(q) ||
        w.ownerName.toLowerCase().includes(q) ||
        w.email.toLowerCase().includes(q) ||
        (w.phone || '').includes(q)
    );
  }, [workshops, search]);

  // Workshops belonging to the stat-card category shown in the modal.
  const workshopsInCategory = useMemo(() => {
    if (!categoryModal) return [];
    const sorted = [...workshops].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    switch (categoryModal) {
      case 'pending':
        return sorted.filter((w) => w.status === 'pending');
      case 'active':
        return sorted.filter((w) => w.status === 'active' && !isSubscriptionExpired(w));
      case 'inactive':
        return sorted.filter((w) => w.status === 'suspended' || (w.status === 'active' && isSubscriptionExpired(w)));
      default:
        return sorted;
    }
  }, [categoryModal, workshops]);

  const patchWorkshop = (id: string, patch: Partial<WorkshopAccount>) => {
    onUpdateWorkshops(workshops.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  /**
   * Applies a workshop patch: in Supabase mode this executes
   * supabase.from('workshops').update(...) via onWorkshopUpdate and the
   * list updates immediately on success; locally it just patches state.
   * Returns whether the patch succeeded so callers can react (e.g. WhatsApp on activation).
   */
  const applyWorkshopPatch = async (w: WorkshopAccount, patch: Partial<WorkshopAccount>, successMsg: string): Promise<boolean> => {
    if (onWorkshopUpdate) {
      setActingId(w.id);
      try {
        const ok = await onWorkshopUpdate(w.id, patch);
        if (ok) toast.success(successMsg);
        return ok;
      } finally {
        setActingId(null);
      }
    }
    patchWorkshop(w.id, patch);
    toast.success(successMsg);
    return true;
  };

  // ---------- WhatsApp activation notification ----------
  const workshopPhoneRaw = (w: WorkshopAccount) =>
    ((w as unknown as { whatsapp?: string }).whatsapp || w.phone || '').trim();

  const buildWhatsAppLink = (w: WorkshopAccount, text: string): string | null => {
    const raw = workshopPhoneRaw(w);
    if (!raw) return null;
    const normalized = normalizePhoneForWhatsApp(raw, w.countryId);
    return normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}` : null;
  };

  const activationMessage = (w: WorkshopAccount, planLabel: string): string => {
    const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return `مرحباً ${w.ownerName}، يسعدنا إخبارك بأنه تم تفعيل حساب ورشتك (${w.shopName}) بنجاح! مدة الاشتراك: ${planLabel}. يمكنك تسجيل الدخول الآن والبدء في العمل عبر الرابط: ${siteUrl}.`;
  };

  const openWhatsAppLink = (link: string) => {
    const win = window.open(link, '_blank', 'noopener,noreferrer');
    if (!win) {
      // Popup blocked: keep a direct button in the toast so the admin can open it.
      toast.success('تم تجهيز رسالة واتساب التفعيل — افتحها الآن من الزر التالي:', {
        action: {
          label: 'فتح واتساب',
          onClick: () => {
            window.open(link, '_blank', 'noopener,noreferrer');
          },
        },
      });
    }
  };

  /** Manual "إشعار واتساب" button: sends the activation message to the workshop owner. */
  const handleSendWhatsApp = (w: WorkshopAccount) => {
    const link = buildWhatsAppLink(w, activationMessage(w, w.planLabel || 'تجريبي 7 أيام'));
    if (!link) {
      toast.error(`لا يوجد رقم واتساب مسجل لورشة «${w.shopName}»`);
      return;
    }
    openWhatsAppLink(link);
  };

  /** Auto-opens WhatsApp right after an approval/activation succeeds. */
  const openActivationWhatsApp = (w: WorkshopAccount, planLabel: string) => {
    const link = buildWhatsAppLink(w, activationMessage(w, planLabel));
    if (!link) {
      toast.info(`تم تفعيل ورشة «${w.shopName}» — لا يوجد رقم واتساب مسجل لديها لإرسال إشعار التفعيل`);
      return;
    }
    openWhatsAppLink(link);
  };

  const handleApprove = async (w: WorkshopAccount) => {
    const needsTrial = !w.subscriptionEndsAt || isSubscriptionExpired(w);
    const planLabel = needsTrial ? 'تجريبي 7 أيام' : w.planLabel;
    const ok = await applyWorkshopPatch(
      w,
      {
        status: 'active',
        subscriptionEndsAt: needsTrial ? addDaysISO(7) : w.subscriptionEndsAt,
        planLabel,
      },
      `تمت الموافقة على ورشة «${w.shopName}» وتفعيل حسابها بنجاح`
    );
    // Immediately after the workshop becomes active in Supabase, notify its owner on WhatsApp.
    if (ok) openActivationWhatsApp(w, planLabel);
  };

  const handleToggleSuspend = async (w: WorkshopAccount) => {
    if (w.status === 'suspended') {
      await applyWorkshopPatch(w, { status: 'active' }, `تمت إعادة تفعيل حساب «${w.shopName}»`);
    } else {
      await applyWorkshopPatch(w, { status: 'suspended' }, `تم إيقاف حساب «${w.shopName}»`);
    }
  };

  const handleSetPlan = async (w: WorkshopAccount, plan: SubscriptionPlan) => {
    if (plan.days === null) {
      await applyWorkshopPatch(
        w,
        { subscriptionEndsAt: null, planLabel: plan.labelAr },
        `تم جعل اشتراك «${w.shopName}» مفتوحاً دون انتهاء`
      );
      return;
    }
    const currentEnd = w.subscriptionEndsAt ? new Date(w.subscriptionEndsAt) : null;
    const base = currentEnd && currentEnd.getTime() > Date.now() ? currentEnd : new Date();
    await applyWorkshopPatch(
      w,
      { subscriptionEndsAt: addDaysISO(plan.days, base), planLabel: plan.labelAr },
      `تم تمديد اشتراك «${w.shopName}» لمدة: ${plan.labelAr}`
    );
  };

  const handleRefresh = async () => {
    if (!onRefreshWorkshops || refreshing) return;
    setRefreshing(true);
    try {
      await onRefreshWorkshops();
    } finally {
      setRefreshing(false);
    }
  };

  const statusBadge = (w: WorkshopAccount) => {
    if (w.status === 'pending') {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 whitespace-nowrap">
          قيد المراجعة
        </span>
      );
    }
    if (w.status === 'suspended') {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 whitespace-nowrap">
          موقوف / محظور
        </span>
      );
    }
    if (isSubscriptionExpired(w)) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-100 text-orange-800 border border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 whitespace-nowrap">
          منتهي الاشتراك
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 whitespace-nowrap">
        نشط
      </span>
    );
  };

  const subscriptionCell = (w: WorkshopAccount) => {
    if (!w.subscriptionEndsAt) {
      return <span className="font-bold text-emerald-600">مفتوح ∞</span>;
    }
    const days = remainingDays(w.subscriptionEndsAt);
    return (
      <div className="space-y-0.5">
        <div className="font-bold text-foreground font-mono text-xs">{formatDate(w.subscriptionEndsAt)}</div>
        <div className={`text-[11px] font-bold ${days !== null && days < 0 ? 'text-rose-600' : days !== null && days <= 7 ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
          {w.planLabel}
          {days !== null ? (days < 0 ? ` (منتهٍ منذ ${Math.abs(days)} يوم)` : ` (متبقي ${days} يوم)`) : ''}
        </div>
      </div>
    );
  };

  const actionsFor = (w: WorkshopAccount) => {
    const hasPhone = !!workshopPhoneRaw(w);
    return (
    <div className="flex flex-wrap items-center gap-1.5">
      {w.status === 'pending' && (
        <button
          type="button"
          onClick={() => void handleApprove(w)}
          disabled={actingId === w.id}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-all disabled:opacity-60 disabled:pointer-events-none"
        >
          {actingId === w.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          موافقة وتفعيل
        </button>
      )}
      {w.status !== 'pending' && w.status !== 'suspended' && (
        <button
          type="button"
          onClick={() => void handleToggleSuspend(w)}
          disabled={actingId === w.id}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 text-[11px] font-bold hover:bg-rose-100 transition-all disabled:opacity-60 disabled:pointer-events-none"
        >
          {actingId === w.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Ban className="w-3.5 h-3.5" />}
          إيقاف / حظر
        </button>
      )}
      {w.status === 'suspended' && (
        <button
          type="button"
          onClick={() => void handleToggleSuspend(w)}
          disabled={actingId === w.id}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition-all disabled:opacity-60 disabled:pointer-events-none"
        >
          {actingId === w.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlayCircle className="w-3.5 h-3.5" />}
          تفعيل الحساب
        </button>
      )}
      <button
        type="button"
        onClick={() => handleSendWhatsApp(w)}
        disabled={actingId === w.id || !hasPhone}
        title={hasPhone ? 'إرسال إشعار واتساب لصاحب الورشة' : 'لا يوجد رقم واتساب مسجل لهذه الورشة'}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 text-[11px] font-bold hover:bg-emerald-100 transition-all disabled:opacity-50 disabled:pointer-events-none"
      >
        <MessageCircle className="w-3.5 h-3.5" />
        إشعار واتساب
      </button>
      <select
        value=""
        disabled={actingId === w.id}
        onChange={(e) => {
          const plan = SUBSCRIPTION_PLANS.find((p) => p.id === e.target.value);
          if (plan) void handleSetPlan(w, plan);
        }}
        className="px-2 py-1.5 rounded-lg bg-muted border border-border text-[11px] font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer disabled:opacity-60 disabled:pointer-events-none"
        title="تحديد أو تمديد مدة الاشتراك"
      >
        <option value="" disabled>
          تمديد الاشتراك…
        </option>
        {SUBSCRIPTION_PLANS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.labelAr}
          </option>
        ))}
      </select>
    </div>
    );
  };

  const statCards: { key: StatCategory; label: string; value: number; icon: typeof Building2; color: string }[] = [
    { key: 'total', label: 'إجمالي الورش المسجلة', value: stats.total, icon: Building2, color: 'text-primary bg-primary/10' },
    { key: 'pending', label: 'قيد المراجعة', value: stats.pending, icon: Hourglass, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' },
    { key: 'active', label: 'اشتراكات نشطة', value: stats.active, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' },
    { key: 'inactive', label: 'منتهية / موقوفة', value: stats.expired + stats.suspended, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40' },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-l from-rose-600/10 via-primary/5 to-card rounded-3xl p-6 border border-border/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-600/25 shrink-0">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-black tracking-tight text-foreground flex flex-wrap items-center gap-2">
              لوحة تحكم المدير العام
              <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black tracking-wide" dir="ltr">
                SUPER ADMIN
              </span>
            </h2>
            <p className="text-muted-foreground text-sm font-medium mt-0.5">
              صفحة سرية خاصة بإدارة المنصة: الموافقة على الورش، إيقاف الحسابات، والتحكم في مدد الاشتراك.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-card border border-border text-xs font-bold text-foreground hover:bg-muted transition-all shadow-xs active:scale-95 disabled:opacity-60 disabled:pointer-events-none shrink-0"
          title="جلب أحدث الحسابات المسجلة من قاعدة البيانات"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'جارٍ التحديث…' : 'تحديث القائمة'}
        </button>
      </div>

      {/* Stats — clickable: each card opens a modal with only its category's workshops */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setCategoryModal(card.key)}
            title={`عرض قائمة «${card.label}»`}
            className="bg-card rounded-3xl p-5 border border-border shadow-xs flex items-center gap-3 text-right cursor-pointer hover:shadow-lg hover:ring-2 hover:ring-primary/40 active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted-foreground truncate">{card.label}</p>
              <h3 className="text-2xl font-black text-foreground font-mono">{card.value}</h3>
              <p className="text-[10px] font-bold text-primary">اضغط لعرض القائمة</p>
            </div>
          </button>
        ))}
      </div>

      {/* Super Admin Profile & Security */}
      <div className="bg-card rounded-3xl border border-border shadow-xs p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-rose-600/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-black text-lg text-foreground flex flex-wrap items-center gap-2">
              إعدادات حساب المدير العام
              <span className="text-[11px] font-bold text-muted-foreground" dir="ltr">(Super Admin Profile &amp; Security)</span>
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              عدّل بيانات دخول المدير العام ورقم واتساب الإدارة واسم صاحب الحقوق / المطور الظاهر في تذييل المنصة. تُحفظ التعديلات فوراً، وسيتم تسجيل الدخول القادم بالبريد وكلمة المرور الجديدين فقط.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">الاسم المعروض للإدارة</label>
            <div className="relative">
              <User className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="المدير العام"
                className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">البريد الإلكتروني لتسجيل دخول المدير العام</label>
            <div className="relative">
              <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="superadmin@workshopmanager.com"
                dir="ltr"
                className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono text-left"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">رقم واتساب الإدارة</label>
            <div className="relative">
              <MessageCircle className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="tel"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                placeholder="+966500000000"
                dir="ltr"
                className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono text-left"
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">يظهر هذا الرقم للورش عند انتهاء اشتراكهم أو طلب المساعدة.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">اسم صاحب الحقوق / المطور</label>
            <div className="relative">
              <Copyright className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={copyrightName}
                onChange={(e) => setCopyrightName(e.target.value)}
                placeholder="Albirir Ali Ahmad"
                dir="ltr"
                className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring text-left"
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">يظهر هذا الاسم في تذييل جميع صفحات المنصة بجانب حقوق النشر.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-muted-foreground mb-1.5">رابط تواصل المطور (اختياري)</label>
            <div className="relative">
              <Link2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={copyrightLink}
                onChange={(e) => setCopyrightLink(e.target.value)}
                placeholder="https://wa.me/9665xxxxxxxx"
                dir="ltr"
                className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono text-left"
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">عند إدخال رابط سيظهر اسم المطور في التذييل كرابط قابل للضغط.</p>
          </div>
        </div>

        {/* Change password subsection */}
        <div className="border-t border-border pt-5 space-y-4">
          <div>
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              تغيير كلمة المرور
            </h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">اترك الحقول فارغة إذا كنت لا تريد تغيير كلمة المرور الحالية.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {([
              { label: 'كلمة المرور الحالية', value: currentPassword, setter: setCurrentPassword, show: showCurrent, setShow: setShowCurrent },
              { label: 'كلمة المرور الجديدة', value: newPassword, setter: setNewPassword, show: showNew, setShow: setShowNew },
              { label: 'تأكيد كلمة المرور الجديدة', value: confirmPassword, setter: setConfirmPassword, show: showConfirm, setShow: setShowConfirm },
            ]).map((field) => (
              <div key={field.label}>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">{field.label}</label>
                <div className="relative">
                  <KeyRound className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type={field.show ? 'text' : 'password'}
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    autoComplete="off"
                    className="w-full pl-11 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono text-left"
                  />
                  <button
                    type="button"
                    onClick={() => field.setShow(!field.show)}
                    title={field.show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted-foreground hover:text-foreground transition-all"
                  >
                    {field.show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => void handleSaveProfile()}
            disabled={savingProfile}
            className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white px-6 py-3 rounded-2xl font-bold text-sm shadow-lg shadow-rose-600/25 transition-all active:scale-98 disabled:opacity-60 disabled:pointer-events-none"
          >
            <Save className="w-4 h-4" />
            {savingProfile ? 'جارٍ الحفظ…' : 'حفظ بيانات الإدارة'}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-card rounded-2xl p-4 border border-border shadow-xs">
        <div className="relative max-w-md">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الورشة، المالك، البريد الإلكتروني أو رقم الهاتف…"
            className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
          <CalendarClock className="w-3.5 h-3.5" />
          تمديد الاشتراك يُحسب من تاريخ الانتهاء الحالي إذا كان ما زال سارياً، وإلا من اليوم. خيار «مفتوح» يلغي تاريخ الانتهاء نهائياً.
        </p>
      </div>

      {/* Active workshops only (desktop table + mobile cards) */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-black text-foreground flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              الورش النشطة
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
              المشتركون الحاليون في المنصة وتواريخ انتهاء اشتراكاتهم — لعرض باقي الفئات (قيد المراجعة / منتهية / موقوفة) اضغط على البطاقات الإحصائية في الأعلى.
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 text-xs font-bold whitespace-nowrap">
            {filtered.length} ورشة نشطة
          </span>
        </div>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground px-4 text-center">
            <Building2 className="w-10 h-10 text-muted-foreground/40" />
            <p className="font-bold text-base">لا توجد ورش نشطة حالياً مطابقة لبحثك</p>
            <p className="text-xs leading-relaxed">تظهر هنا الورش المشتركة حالياً فقط. لعرض ورش «قيد المراجعة» أو «منتهية / موقوفة» اضغط على البطاقات الإحصائية في أعلى الصفحة.</p>
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-border">
              {filtered.map((w) => (
                <div key={w.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-foreground text-sm truncate">{w.shopName}</div>
                    {statusBadge(w)}
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>المالك: <span className="font-bold text-foreground">{w.ownerName}</span></p>
                    <p dir="ltr" className="text-left font-mono">{w.email}</p>
                    <p>
                      {getCountry(w.countryId).nameAr} ·{' '}
                      {w.phone ? <span dir="ltr" className="font-mono">{w.phone}</span> : 'بدون هاتف'} · تسجيل: {formatDate(w.createdAt)}
                    </p>
                  </div>
                  <div className="text-xs">{subscriptionCell(w)}</div>
                  {actionsFor(w)}
                </div>
              ))}
            </div>

            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-right text-sm min-w-[900px]">
                <thead className="bg-muted/50 text-muted-foreground text-xs border-b border-border">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">الورشة / المالك</th>
                    <th className="px-5 py-3.5 font-bold">البريد الإلكتروني</th>
                    <th className="px-5 py-3.5 font-bold">الدولة والهاتف</th>
                    <th className="px-5 py-3.5 font-bold">تاريخ التسجيل</th>
                    <th className="px-5 py-3.5 font-bold">حالة الحساب</th>
                    <th className="px-5 py-3.5 font-bold">انتهاء الاشتراك</th>
                    <th className="px-5 py-3.5 font-bold">تحكم المدير العام</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((w) => (
                    <tr key={w.id} className="hover:bg-muted/30 transition-colors align-top">
                      <td className="px-5 py-4">
                        <div className="font-bold text-foreground">{w.shopName}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{w.ownerName}</div>
                      </td>
                      <td className="px-5 py-4">
                        <span dir="ltr" className="font-mono text-xs text-muted-foreground">{w.email}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-semibold text-foreground text-xs">{getCountry(w.countryId).nameAr}</div>
                        <div dir="ltr" className="text-left font-mono text-xs text-muted-foreground mt-0.5">
                          {w.phone || '—'}
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-muted-foreground whitespace-nowrap">{formatDate(w.createdAt)}</td>
                      <td className="px-5 py-4">{statusBadge(w)}</td>
                      <td className="px-5 py-4">{subscriptionCell(w)}</td>
                      <td className="px-5 py-4">{actionsFor(w)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Category modal: opened from the clickable stat cards; shows ONLY that
          category's workshops with all quick admin controls, without scrolling down. */}
      {categoryModal && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4" dir="rtl" role="dialog" aria-modal="true" aria-label={CATEGORY_META[categoryModal].title}>
          <button
            type="button"
            aria-label="إغلاق النافذة"
            onClick={() => setCategoryModal(null)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-default"
          />
          <div className="relative bg-card w-full max-w-3xl max-h-[92dvh] sm:max-h-[85vh] rounded-t-3xl sm:rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="font-black text-lg text-foreground flex flex-wrap items-center gap-2">
                  {CATEGORY_META[categoryModal].title}
                  <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
                    {workshopsInCategory.length} ورشة
                  </span>
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{CATEGORY_META[categoryModal].desc}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onRefreshWorkshops && (
                  <button
                    type="button"
                    onClick={() => void handleRefresh()}
                    disabled={refreshing}
                    title="تحديث القائمة من قاعدة البيانات"
                    className="p-2 rounded-xl bg-muted text-foreground hover:bg-muted/70 transition-all disabled:opacity-60 disabled:pointer-events-none"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCategoryModal(null)}
                  aria-label="إغلاق"
                  className="p-2 rounded-xl bg-muted text-muted-foreground hover:text-foreground transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 space-y-3">
              {workshopsInCategory.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground px-4 text-center">
                  <Building2 className="w-10 h-10 text-muted-foreground/40" />
                  <p className="font-bold text-base">لا توجد ورش في هذه الفئة حالياً</p>
                  <p className="text-xs">ستظهر هنا الورش التابعة لفئة «{CATEGORY_META[categoryModal].title}» فور وجودها.</p>
                </div>
              ) : (
                workshopsInCategory.map((w) => (
                  <div key={w.id} className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-extrabold text-foreground text-sm truncate">{w.shopName}</div>
                      {statusBadge(w)}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <p>المالك: <span className="font-bold text-foreground">{w.ownerName}</span></p>
                      <p dir="ltr" className="text-left font-mono truncate">{w.email}</p>
                      <p>
                        {getCountry(w.countryId).nameAr} ·{' '}
                        {workshopPhoneRaw(w) ? <span dir="ltr" className="font-mono">{workshopPhoneRaw(w)}</span> : 'بدون هاتف'}
                      </p>
                      <p>تسجيل: <span className="font-mono">{formatDate(w.createdAt)}</span></p>
                    </div>
                    <div className="text-xs border-t border-border/60 pt-2">{subscriptionCell(w)}</div>
                    {actionsFor(w)}
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3 border-t border-border shrink-0">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 shrink-0" />
                تُحفظ كل التعديلات (موافقة وتفعيل، تمديد الاشتراك، إيقاف الحساب) مباشرة في قاعدة البيانات وتظهر هنا فوراً.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
