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
} from 'lucide-react';
import { toast } from 'sonner';
import { getCountry } from '@/lib/countries';
import {
  SUBSCRIPTION_PLANS,
  SubscriptionPlan,
  SuperAdminProfile,
  WorkshopAccount,
  addDaysISO,
  isSubscriptionExpired,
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

export default function SuperAdminPanel({ workshops, onUpdateWorkshops, superAdminProfile, onSaveSuperAdminProfile, verifyCurrentPassword, onWorkshopUpdate, onRefreshWorkshops }: SuperAdminPanelProps) {
  const [search, setSearch] = useState('');
  const [actingId, setActingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Super admin profile & security form state
  const [profileName, setProfileName] = useState(superAdminProfile.name);
  const [profileEmail, setProfileEmail] = useState(superAdminProfile.email);
  const [supportPhone, setSupportPhone] = useState(superAdminProfile.supportPhone);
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...workshops].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    if (!q) return sorted;
    return sorted.filter(
      (w) =>
        w.shopName.toLowerCase().includes(q) ||
        w.ownerName.toLowerCase().includes(q) ||
        w.email.toLowerCase().includes(q) ||
        (w.phone || '').includes(q)
    );
  }, [workshops, search]);

  const patchWorkshop = (id: string, patch: Partial<WorkshopAccount>) => {
    onUpdateWorkshops(workshops.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  };

  /**
   * Applies a workshop patch: in Supabase mode this executes
   * supabase.from('workshops').update(...) via onWorkshopUpdate and the
   * list updates immediately on success; locally it just patches state.
   */
  const applyWorkshopPatch = async (w: WorkshopAccount, patch: Partial<WorkshopAccount>, successMsg: string) => {
    if (onWorkshopUpdate) {
      setActingId(w.id);
      try {
        const ok = await onWorkshopUpdate(w.id, patch);
        if (ok) toast.success(successMsg);
      } finally {
        setActingId(null);
      }
      return;
    }
    patchWorkshop(w.id, patch);
    toast.success(successMsg);
  };

  const handleApprove = async (w: WorkshopAccount) => {
    const needsTrial = !w.subscriptionEndsAt || isSubscriptionExpired(w);
    await applyWorkshopPatch(
      w,
      {
        status: 'active',
        subscriptionEndsAt: needsTrial ? addDaysISO(7) : w.subscriptionEndsAt,
        planLabel: needsTrial ? 'تجريبي 7 أيام' : w.planLabel,
      },
      `تمت الموافقة على ورشة «${w.shopName}» وتفعيل حسابها بنجاح`
    );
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

  const actionsFor = (w: WorkshopAccount) => (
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

  const statCards = [
    { label: 'إجمالي الورش المسجلة', value: stats.total, icon: Building2, color: 'text-primary bg-primary/10' },
    { label: 'قيد المراجعة', value: stats.pending, icon: Hourglass, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' },
    { label: 'اشتراكات نشطة', value: stats.active, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' },
    { label: 'منتهية / موقوفة', value: stats.expired + stats.suspended, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40' },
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

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-card rounded-3xl p-5 border border-border shadow-xs flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${card.color}`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-muted-foreground truncate">{card.label}</p>
              <h3 className="text-2xl font-black text-foreground font-mono">{card.value}</h3>
            </div>
          </div>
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
              عدّل بيانات دخول المدير العام ورقم واتساب الإدارة. تُحفظ التعديلات فوراً، وسيتم تسجيل الدخول القادم بالبريد وكلمة المرور الجديدين فقط.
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
                placeholder="superadmin@salesphone.local"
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

      {/* Workshops table (desktop) + cards (mobile) */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground px-4 text-center">
            <Building2 className="w-10 h-10 text-muted-foreground/40" />
            <p className="font-bold text-base">لا توجد ورش مسجلة مطابقة لبحثك</p>
            <p className="text-xs">ستظهر هنا جميع الورش فور تسجيلها في المنصة بانتظار المراجعة.</p>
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
    </div>
  );
}
