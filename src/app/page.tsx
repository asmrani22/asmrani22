'use client';

import React, { useState, useEffect } from 'react';
import { RepairItem, InventoryItem, ExpenseItem, ShopSettings, RepairStatus, Supplier, Technician } from '@/types/repair';
import { initialTickets, initialInventory, initialExpenses, initialShopSettings, initialSuppliers, initialTechnicians } from '@/data/initialData';
import { calculateWarrantyExpiry } from '@/lib/warranty';
import LandingPage from '@/components/LandingPage';
import SuppliersTab from '@/components/SuppliersTab';
import TechniciansTab from '@/components/TechniciansTab';
import AuthModal, { PlatformUser } from '@/components/AuthModal';
import SuperAdminPanel from '@/components/SuperAdminPanel';
import PendingApprovalScreen from '@/components/PendingApprovalScreen';
import SetNewPasswordModal from '@/components/SetNewPasswordModal';
import BrandLogo from '@/components/BrandLogo';
import {
  AUTH_KEY,
  SuperAdminProfile,
  WorkshopAccount,
  WorkshopStatus,
  isSubscriptionExpired,
  loadSuperAdminProfile,
  loadWorkshops,
  saveSuperAdminProfile,
  saveWorkshops,
} from '@/lib/platform';
import { supabase } from '@/lib/supabase';
import {
  COMMUNITY_UPDATED_EVENT,
  DEFAULT_SUPPORT_PHONE,
  WorkshopProfile,
  deleteExpense,
  deleteInventoryItem,
  deleteSupplier,
  deleteTechnician,
  deleteTicket,
  fetchAllWorkshops,
  fetchAppReviews,
  fetchCommunityPosts,
  fetchExpenses,
  fetchInventory,
  fetchPlatformCopyright,
  fetchPlatformSupportPhone,
  fetchShopSettingsRow,
  fetchSuppliers,
  fetchTechnicians,
  fetchTickets,
  fetchWorkshopById,
  insertExpense,
  insertInventoryItem,
  insertSupplier,
  insertTechnician,
  insertTicket,
  patchWorkshopRow,
  resolveWorkshopForUser,
  rowToShopSettings,
  savePlatformCopyright,
  savePlatformSupportPhone,
  saveShopSettingsRow,
  searchPublicTickets,
  updateSupplier,
  updateTicket,
  updateWorkshopById,
} from '@/lib/db';
import TopNavbar from '@/components/TopNavbar';
import { AppSettingsProvider } from '@/lib/AppSettingsContext';
import { applyThemeVars, getThemePreset } from '@/lib/theme';
import { X, Wrench, Sun, Moon, Globe, MessageCircle, Eye, Lock, UserPlus, AlertTriangle, Loader2, MessagesSquare, Star } from 'lucide-react';
import { getCountry, normalizePhoneForWhatsApp } from '@/lib/countries';
import SplitDetailsPane from '@/components/SplitDetailsPane';
import DashboardTab from '@/components/DashboardTab';
import TicketsTab from '@/components/TicketsTab';
import InventoryTab from '@/components/InventoryTab';
import SettingsTab from '@/components/SettingsTab';
import ReportsTab from '@/components/ReportsTab';
import CommunityTab from '@/components/CommunityTab';
import TrackingTab from '@/components/TrackingTab';
import AddEditTicketModal from '@/components/AddEditTicketModal';
import PrintReceiptModal from '@/components/PrintReceiptModal';
import DeviceStickerModal from '@/components/DeviceStickerModal';
import WhatsAppModal from '@/components/WhatsAppModal';
import { Toaster, toast } from 'sonner';

const COMMUNITY_LAST_SEEN_KEY = 'workshop_manager_community_last_seen_v1';

function loadCommunityLastSeen(): number {
  try {
    const raw = localStorage.getItem(COMMUNITY_LAST_SEEN_KEY);
    const parsed = raw ? Date.parse(raw) : NaN;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveCommunityLastSeen(at: number): void {
  try {
    localStorage.setItem(COMMUNITY_LAST_SEEN_KEY, new Date(at).toISOString());
  } catch {
    // ignore storage errors
  }
}

export default function Home() {
  // Auth state
  const [currentUser, setCurrentUser] = useState<PlatformUser | null>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_auth_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return null;
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [workshops, setWorkshops] = useState<WorkshopAccount[]>(() =>
    typeof window !== 'undefined' ? loadWorkshops() : []
  );
  const [guestWarnOpen, setGuestWarnOpen] = useState(false);
  const [passwordRecoveryOpen, setPasswordRecoveryOpen] = useState(false);
  const [superAdminProfile, setSuperAdminProfile] = useState<SuperAdminProfile>(() => loadSuperAdminProfile());

  // Supabase session state: the workshop profile row linked to the signed-in auth user.
  const [sbProfile, setSbProfile] = useState<WorkshopProfile | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [supportPhone, setSupportPhone] = useState<string>(DEFAULT_SUPPORT_PHONE);
  const [publicShopInfo, setPublicShopInfo] = useState<{ shopName?: string; shopPhone?: string; shopAddress?: string; countryId?: string } | null>(null);
  const resolvedUserIdRef = React.useRef<string | null>(null);
  const settingsHydratedForRef = React.useRef<string | null>(null);

  const isGuest = currentUser?.role === 'guest';
  const isSuperAdmin = currentUser?.role === 'superadmin';
  const isSupabaseMode = !!sbProfile && currentUser?.role !== 'guest';

  useEffect(() => {
    let cancelled = false;
    void fetchPlatformCopyright()
      .then((copyright) => {
        if (cancelled) return;
        setSuperAdminProfile((prev) => ({
          ...prev,
          copyrightName: copyright.name,
          copyrightLink: copyright.link,
        }));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  // Establish the Supabase session on mount and keep it in sync.
  // Signed-in workshops/super admins get all data from Supabase; guest mode
  // (and only guest mode) keeps using the local demo data.
  useEffect(() => {
    let mounted = true;
    const isPasswordResetArrival =
      window.location.hash.includes('type=recovery') ||
      new URLSearchParams(window.location.search).get('reset-password') === '1';

    const applyProfile = async (userId: string, email?: string) => {
      if (resolvedUserIdRef.current === userId) return;
      const profile = await resolveWorkshopForUser({ id: userId, email });
      if (!mounted || !profile) return;
      resolvedUserIdRef.current = userId;
      setSbProfile(profile);
      const platformUser: PlatformUser =
        profile.role === 'super_admin'
          ? {
              name: profile.ownerName,
              email: profile.email,
              shopName: profile.shopName || 'مدير الورشة',
              countryId: profile.countryId,
              role: 'superadmin',
              workshopId: profile.id,
              subscriptionEndsAt: profile.subscriptionEndsAt,
            }
          : {
              name: profile.ownerName,
              email: profile.email,
              shopName: profile.shopName,
              countryId: profile.countryId,
              role: 'workshop',
              workshopId: profile.id,
              subscriptionEndsAt: profile.subscriptionEndsAt,
            };
      setCurrentUser(platformUser);
      try {
        localStorage.setItem(AUTH_KEY, JSON.stringify(platformUser));
      } catch {
        // ignore storage errors
      }
      if (profile.role === 'super_admin') {
        fetchAllWorkshops().then((rows) => {
          if (!mounted) return;
          setWorkshops(rows);
          const me = rows.find((r) => r.id === profile.id);
          if (me) {
            setSuperAdminProfile({
              name: me.ownerName,
              email: me.email,
              password: '',
              supportPhone: me.whatsapp || me.phone || DEFAULT_SUPPORT_PHONE,
            });
          }
        });
      } else {
        setWorkshops([profile]);
      }
      fetchPlatformSupportPhone().then((phone) => {
        if (mounted) setSupportPhone(phone);
      });
    };

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const user = data.session?.user;
        if (user) {
          if (isPasswordResetArrival) setPasswordRecoveryOpen(true);
          await applyProfile(user.id, user.email);
        } else {
          // No Supabase session: drop any legacy pre-migration local workshop session.
          setCurrentUser((prev) => {
            if (prev && prev.role !== 'guest') {
              try {
                localStorage.removeItem(AUTH_KEY);
              } catch {
                // ignore
              }
              return null;
            }
            return prev;
          });
        }
        if (mounted) setAuthChecked(true);
      })
      .catch(() => {
        if (mounted) setAuthChecked(true);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecoveryOpen(true);
      const user = session?.user;
      if (user) {
        void applyProfile(user.id, user.email);
      } else if (resolvedUserIdRef.current) {
        resolvedUserIdRef.current = null;
        setSbProfile(null);
        setCurrentUser((prev) => (prev?.role === 'guest' ? prev : null));
      }
    });

    fetchPlatformSupportPhone().then((phone) => {
      if (mounted) setSupportPhone(phone);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleUpdateWorkshops = (next: WorkshopAccount[]) => {
    const prevList = workshops;
    setWorkshops(next);
    if (isSupabaseMode && isSuperAdmin) {
      const prevById = new Map(prevList.map((w) => [w.id, w]));
      next.forEach((w) => {
        const prev = prevById.get(w.id);
        if (!prev || JSON.stringify(prev) !== JSON.stringify(w)) {
          void updateWorkshopById(w.id, w).then((ok) => {
            if (!ok) toast.error(`تعذّر حفظ تغييرات الورشة «${w.shopName}» في قاعدة البيانات`);
          });
        }
      });
      return;
    }
    saveWorkshops(next);
  };

  /**
   * Direct Supabase update for a single workshop (used by Super Admin panel
   * buttons): executes supabase.from('workshops').update(...) immediately,
   * updates the on-screen list right away, and rolls back by refetching
   * from Supabase if the write fails.
   */
  const handleWorkshopPatch = async (id: string, patch: Partial<WorkshopAccount>): Promise<boolean> => {
    const target = workshops.find((w) => w.id === id);
    if (!target) return false;
    const updated: WorkshopAccount = { ...target, ...patch };
    setWorkshops((prev) => prev.map((w) => (w.id === id ? updated : w)));
    if (sbProfile && id === sbProfile.id) {
      setSbProfile((prev) => (prev ? { ...prev, ...patch } : prev));
    }
    if (isSupabaseMode && isSuperAdmin) {
      const ok = await patchWorkshopRow(id, patch);
      if (!ok) {
        toast.error(`تعذّر حفظ التغيير للورشة «${target.shopName}» في قاعدة البيانات — تمت إعادة جلب القائمة الحقيقية`);
        const rows = await fetchAllWorkshops();
        if (rows.length > 0) setWorkshops(rows);
        return false;
      }
      return true;
    }
    saveWorkshops(workshops.map((w) => (w.id === id ? updated : w)));
    return true;
  };

  /** Refresh button: refetches the latest workshop accounts from Supabase. */
  const handleRefreshWorkshops = async (): Promise<void> => {
    if (isSupabaseMode && isSuperAdmin) {
      const rows = await fetchAllWorkshops();
      setWorkshops(rows);
      if (sbProfile) {
        const me = rows.find((r) => r.id === sbProfile.id);
        if (me) {
          setSbProfile(me);
          setSuperAdminProfile({
            name: me.ownerName,
            email: me.email,
            password: '',
            supportPhone: me.whatsapp || me.phone || DEFAULT_SUPPORT_PHONE,
          });
        }
      }
      toast.success(`تم تحديث قائمة الورش من قاعدة البيانات (${rows.length} حساب)`);
      return;
    }
    setWorkshops(loadWorkshops());
  };

  /**
   * Pending-screen status check: re-fetches this workshop's row from Supabase.
   * When the admin has activated it, the fresh profile is applied everywhere,
   * so the gate opens and the user lands in the workshop dashboard instantly.
   */
  const handleCheckWorkshopStatus = async (): Promise<WorkshopStatus | null> => {
    const targetId = sbProfile?.id || currentUser?.workshopId;
    if (targetId) {
      const fresh = await fetchWorkshopById(targetId);
      if (fresh) {
        setSbProfile(fresh);
        setWorkshops((prev) =>
          prev.some((w) => w.id === fresh.id) ? prev.map((w) => (w.id === fresh.id ? fresh : w)) : [fresh]
        );
        const mapped: PlatformUser = {
          name: fresh.ownerName,
          email: fresh.email,
          shopName: fresh.shopName,
          countryId: fresh.countryId,
          role: 'workshop',
          workshopId: fresh.id,
          subscriptionEndsAt: fresh.subscriptionEndsAt,
        };
        setCurrentUser(mapped);
        try {
          localStorage.setItem(AUTH_KEY, JSON.stringify(mapped));
        } catch {
          // ignore storage errors
        }
        return fresh.status;
      }
      return null;
    }
    // Local (non-Supabase) fallback: re-read the local workshop registry.
    const local = loadWorkshops().find(
      (w) => (currentUser?.workshopId && w.id === currentUser.workshopId) || (currentUser && w.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase())
    );
    if (local) {
      setWorkshops(loadWorkshops());
      return local.status;
    }
    return null;
  };

  const handleSaveSuperAdminProfile = async (profile: SuperAdminProfile): Promise<boolean> => {
    if (isSupabaseMode && sbProfile) {
      try {
        const ok = await updateWorkshopById(sbProfile.id, {
          ...sbProfile,
          ownerName: profile.name,
          email: profile.email,
          phone: profile.supportPhone,
        });
        if (!ok) {
          toast.error('تعذّر حفظ بيانات الإدارة في قاعدة البيانات. حاول مجدداً.');
          return false;
        }
        await savePlatformSupportPhone(profile.supportPhone);
        await savePlatformCopyright(profile.copyrightName || '', profile.copyrightLink || '');
        setSupportPhone(profile.supportPhone.replace(/[^0-9]/g, '') || DEFAULT_SUPPORT_PHONE);
        if (profile.password && profile.password !== superAdminProfile.password) {
          const { error } = await supabase.auth.updateUser({ password: profile.password });
          if (error) {
            toast.error(error.message);
            return false;
          }
        }
        if (profile.email !== superAdminProfile.email) {
          const { error } = await supabase.auth.updateUser({ email: profile.email });
          if (error) {
            toast.error(error.message);
            return false;
          }
        }
        setSuperAdminProfile({ ...profile, password: '' });
        setSbProfile((prev) =>
          prev ? { ...prev, ownerName: profile.name, email: profile.email, phone: profile.supportPhone, whatsapp: profile.supportPhone } : prev
        );
        setCurrentUser((prev) => (prev ? { ...prev, name: profile.name, email: profile.email } : prev));
        setWorkshops((prev) =>
          prev.map((w) => (w.id === sbProfile.id ? { ...w, ownerName: profile.name, email: profile.email, phone: profile.supportPhone } : w))
        );
        return true;
      } catch (err) {
        console.error(err);
        toast.error('حدث خطأ أثناء حفظ بيانات الإدارة في قاعدة البيانات');
        return false;
      }
    }
    const saved = saveSuperAdminProfile(profile);
    setSuperAdminProfile(saved);
    setCurrentUser((prev) => {
      if (!prev || prev.role !== 'superadmin') return prev;
      const next = { ...prev, name: saved.name, email: saved.email };
      try {
        localStorage.setItem(AUTH_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    return true;
  };

  const handleVerifySuperAdminPassword = async (password: string): Promise<boolean> => {
    const email = currentUser?.email || superAdminProfile.email;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return !error;
  };

  const handleChangeWorkshopPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser || currentUser.role !== 'workshop') {
      return { ok: false, error: 'هذه الميزة متاحة فقط لأصحاب الورش المسجلين في المنصة' };
    }
    if (isSupabaseMode) {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: currentUser.email,
        password: currentPassword,
      });
      if (verifyError) {
        return { ok: false, error: 'كلمة المرور الحالية غير صحيحة' };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        return { ok: false, error: error.message };
      }
      return { ok: true };
    }
    const account = workshops.find(
      (w) =>
        (currentUser.workshopId && w.id === currentUser.workshopId) ||
        w.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase()
    );
    if (!account) {
      return { ok: false, error: 'لم يتم العثور على حساب الورشة الخاص بك' };
    }
    if (account.password && account.password !== currentPassword) {
      return { ok: false, error: 'كلمة المرور الحالية غير صحيحة' };
    }
    handleUpdateWorkshops(workshops.map((w) => (w.id === account.id ? { ...w, password: newPassword } : w)));
    return { ok: true };
  };

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [trackingInitialQuery, setTrackingInitialQuery] = useState<string>('');
  const [forcePublicTracking, setForcePublicTracking] = useState<boolean>(false);
  const [communityBadgeCount, setCommunityBadgeCount] = useState(0);
  const activeTabRef = React.useRef(activeTab);
  const myCommunityWorkshopIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    myCommunityWorkshopIdRef.current = sbProfile?.id || currentUser?.workshopId || null;
  }, [sbProfile?.id, currentUser?.workshopId]);

  useEffect(() => {
    if (activeTab !== 'community') return;
    saveCommunityLastSeen(Date.now());
    setCommunityBadgeCount(0);
  }, [activeTab]);

  const communityUserKey = currentUser ? `${currentUser.role || 'user'}:${currentUser.email}` : null;

  useEffect(() => {
    if (!communityUserKey) return;
    let cancelled = false;
    const lastSeen = loadCommunityLastSeen();
    void Promise.all([fetchCommunityPosts(), fetchAppReviews()])
      .then(([latestPosts, latestReviews]) => {
        if (cancelled) return;
        if (activeTabRef.current === 'community') {
          setCommunityBadgeCount(0);
          return;
        }
        const unseenCount = [
          ...latestPosts.map((post) => post.createdAt),
          ...latestReviews.map((review) => review.createdAt),
        ].filter((createdAt) => {
          const created = Date.parse(createdAt);
          return Number.isFinite(created) && created > lastSeen;
        }).length;
        setCommunityBadgeCount(unseenCount);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [communityUserKey]);

  useEffect(() => {
    if (!communityUserKey) return;
    const handleNewCommunityRow = (kind: 'post' | 'review', row: Record<string, unknown>) => {
      const shopName =
        typeof row.shop_name === 'string' && row.shop_name.trim() ? row.shop_name.trim() : 'ورشة';
      const workshopId = typeof row.workshop_id === 'string' ? row.workshop_id : null;
      if (
        workshopId &&
        myCommunityWorkshopIdRef.current &&
        workshopId === myCommunityWorkshopIdRef.current
      ) {
        if (activeTabRef.current === 'community') saveCommunityLastSeen(Date.now());
        return;
      }
      if (activeTabRef.current === 'community') {
        saveCommunityLastSeen(Date.now());
        window.dispatchEvent(new CustomEvent(COMMUNITY_UPDATED_EVENT));
        return;
      }
      setCommunityBadgeCount((count) => count + 1);
      const message =
        kind === 'post'
          ? `مشاركة جديدة في مجتمع الورش من ${shopName}`
          : `تقييم جديد للتطبيق من ${shopName}`;
      toast.custom(
        (toastId) => (
          <button
            type="button"
            onClick={() => {
              setActiveTab('community');
              toast.dismiss(toastId);
            }}
            className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-right shadow-2xl"
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                kind === 'post'
                  ? 'bg-primary/10 text-primary'
                  : 'bg-amber-100 text-amber-600 dark:bg-amber-950/50'
              }`}
            >
              {kind === 'post' ? (
                <MessagesSquare className="h-5 w-5" />
              ) : (
                <Star className="h-5 w-5" fill="currentColor" />
              )}
            </span>
            <span className="min-w-0 flex-1 text-sm font-bold leading-snug text-foreground">
              {message}
            </span>
            <span className="shrink-0 text-xs font-black text-primary">عرض</span>
          </button>
        ),
        { duration: 6000 }
      );
    };
    const channel = supabase
      .channel('workshop-manager-community-alerts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'community_posts' },
        (payload) => handleNewCommunityRow('post', payload.new as Record<string, unknown>)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'app_reviews' },
        (payload) => handleNewCommunityRow('review', payload.new as Record<string, unknown>)
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [communityUserKey]);

  // Unified LocalStorage State
  const [tickets, setTickets] = useState<RepairItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_tickets_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialTickets;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_inventory_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialInventory;
  });

  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_expenses_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialExpenses;
  });

  const [shopSettings, setShopSettings] = useState<ShopSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_settings_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialShopSettings;
  });

  const currencySymbol =
    shopSettings.language === 'en'
      ? getCountry(shopSettings.countryId).currencySymbolEn
      : getCountry(shopSettings.countryId).currencySymbolAr;

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_suppliers_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialSuppliers;
  });

  const [technicians, setTechnicians] = useState<Technician[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_technicians_v2');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialTechnicians;
  });

  // Supabase mode: load this workshop's data (empty on first login — nothing is seeded).
  const sbWorkshopId = sbProfile?.id;
  useEffect(() => {
    if (!sbWorkshopId || !sbProfile) return;
    let cancelled = false;
    setDataLoading(true);
    (async () => {
      const [tix, inv, exp, sup, tech, settingsRow] = await Promise.all([
        fetchTickets(sbWorkshopId),
        fetchInventory(sbWorkshopId),
        fetchExpenses(sbWorkshopId),
        fetchSuppliers(sbWorkshopId),
        fetchTechnicians(sbWorkshopId),
        fetchShopSettingsRow(sbWorkshopId),
      ]);
      if (cancelled) return;
      setTickets(tix);
      setInventory(inv);
      setExpenses(exp);
      setSuppliers(sup);
      setTechnicians(tech);
      const base: ShopSettings = {
        ...initialShopSettings,
        shopName: sbProfile.shopName || initialShopSettings.shopName,
        shopPhone: sbProfile.phone || initialShopSettings.shopPhone,
        countryId: sbProfile.countryId || 'SA',
      };
      setShopSettings(settingsRow ? rowToShopSettings(settingsRow, base) : base);
      settingsHydratedForRef.current = sbWorkshopId;
      setDataLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sbWorkshopId]);

  // Apply language direction (RTL/LTR) and theme colors
  useEffect(() => {
    const lang = shopSettings.language === 'en' ? 'en' : 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [shopSettings.language]);

  useEffect(() => {
    applyThemeVars(shopSettings.themePreset, shopSettings.customBackground, shopSettings.customAccent);
  }, [shopSettings.themePreset, shopSettings.customBackground, shopSettings.customAccent]);

  // Check URL params on mount for tracking query (e.g. ?track=REP-1001)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const trackVal = params.get('track');
      const pageVal = params.get('page');
      if (trackVal) {
        setTrackingInitialQuery(trackVal);
        setForcePublicTracking(true);
        setActiveTab('tracking');
      } else if (pageVal === 'track') {
        setForcePublicTracking(true);
        setActiveTab('tracking');
      }
    }
  }, []);

  // Reflect saved shop settings on the workshop profile so the TopNavbar,
  // invoices and WhatsApp links update immediately (no reload needed).
  const syncProfileFromSettings = (settings: ShopSettings) => {
    const countryId = settings.countryId || 'SA';
    const whatsapp = normalizePhoneForWhatsApp(settings.shopPhone, countryId);
    const currencyCode = getCountry(countryId).currencyCode;
    setSbProfile((prev) => {
      if (!prev) return prev;
      if (
        prev.shopName === settings.shopName &&
        prev.phone === settings.shopPhone &&
        prev.whatsapp === whatsapp &&
        prev.countryId === countryId &&
        prev.currencyCode === currencyCode
      ) {
        return prev;
      }
      return {
        ...prev,
        shopName: settings.shopName,
        phone: settings.shopPhone,
        whatsapp,
        countryId,
        currencyCode,
      };
    });
    setWorkshops((prev) =>
      prev.map((w) =>
        w.id === sbProfile?.id &&
        (w.shopName !== settings.shopName || w.phone !== settings.shopPhone || w.countryId !== countryId)
          ? { ...w, shopName: settings.shopName, phone: settings.shopPhone, countryId }
          : w
      )
    );
  };

  // Explicit "حفظ الإعدادات" action: upserts shop_settings (onConflict
  // workshop_id) and syncs the workshops row; shows the real DB error.
  const handleSaveSettingsExplicit = async (settings: ShopSettings): Promise<boolean> => {
    if (!isSupabaseMode || !sbProfile) return true;
    const result = await saveShopSettingsRow(sbProfile.id, settings);
    if (!result.ok) {
      toast.error(`تعذّر حفظ الإعدادات في قاعدة البيانات: ${result.error || 'خطأ غير معروف'}`);
      return false;
    }
    syncProfileFromSettings(settings);
    return true;
  };

  // Persistence: Supabase mode writes to the database; guest/landing mode
  // keeps the previous localStorage behavior (demo data on this device only).
  useEffect(() => {
    if (isSupabaseMode) return;
    localStorage.setItem('mobile_repair_tickets_v2', JSON.stringify(tickets));
  }, [tickets, isSupabaseMode]);

  useEffect(() => {
    if (isSupabaseMode) return;
    localStorage.setItem('mobile_repair_inventory_v2', JSON.stringify(inventory));
  }, [inventory, isSupabaseMode]);

  useEffect(() => {
    if (isSupabaseMode) return;
    localStorage.setItem('mobile_repair_expenses_v2', JSON.stringify(expenses));
  }, [expenses, isSupabaseMode]);

  useEffect(() => {
    if (isSupabaseMode && sbProfile) {
      if (settingsHydratedForRef.current !== sbProfile.id) return;
      const timer = setTimeout(() => {
        void saveShopSettingsRow(sbProfile.id, shopSettings).then((result) => {
          if (!result.ok) {
            toast.error(`تعذّر حفظ الإعدادات في قاعدة البيانات: ${result.error || 'خطأ غير معروف'}`, { id: 'settings-save-error' });
          } else {
            syncProfileFromSettings(shopSettings);
          }
        });
      }, 400);
      return () => clearTimeout(timer);
    }
    localStorage.setItem('mobile_repair_settings_v2', JSON.stringify(shopSettings));
  }, [shopSettings, isSupabaseMode, sbProfile]);

  useEffect(() => {
    if (isSupabaseMode) return;
    localStorage.setItem('mobile_repair_suppliers_v2', JSON.stringify(suppliers));
  }, [suppliers, isSupabaseMode]);

  useEffect(() => {
    if (isSupabaseMode) return;
    localStorage.setItem('mobile_repair_technicians_v2', JSON.stringify(technicians));
  }, [technicians, isSupabaseMode]);

  // Modal states
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [ticketToEdit, setTicketToEdit] = useState<RepairItem | null>(null);

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [ticketToPrint, setTicketToPrint] = useState<RepairItem | null>(null);

  const [isStickerModalOpen, setIsStickerModalOpen] = useState(false);
  const [ticketForSticker, setTicketForSticker] = useState<RepairItem | null>(null);

  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [ticketForWhatsApp, setTicketForWhatsApp] = useState<RepairItem | null>(null);

  // Split view state
  const [splitView, setSplitView] = useState(false);
  const [splitRatio, setSplitRatio] = useState<'50-50' | '60-40'>('60-40');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>('الكل');
  const [isMobile, setIsMobile] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  // Track small screens: split view becomes a full-screen modal instead of side panes
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const handleSelectTicketForSplit = (ticket: RepairItem) => {
    setSelectedTicketId(ticket.id);
    if (isMobile) setMobileDetailsOpen(true);
  };

  // Auto-open WhatsApp when a ticket becomes ready for pickup
  const openReadyWhatsApp = (ticket: RepairItem) => {
    const phone = normalizePhoneForWhatsApp(ticket.customerPhone, shopSettings.countryId);
    const remaining =
      ticket.remainingAmount !== undefined
        ? ticket.remainingAmount
        : Math.max(0, ticket.expectedCost - (ticket.depositAmount || 0));
    const currency = getCountry(shopSettings.countryId).currencySymbolAr;
    const message = `مرحباً ${ticket.customerName}، نود إعلامك بأن هاتفك ${ticket.deviceBrand} ${ticket.deviceModel} رقم التذكرة #${ticket.ticketNumber} قد أصبح جاهزاً للاستلام في ${shopSettings.shopName}. المبلغ المتبقي: ${remaining} ${currency}.`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const nextTicketNumber = React.useMemo(() => {
    if (tickets.length === 0) return 'REP-1001';
    const numbers = tickets.map(t => {
      const numStr = t.ticketNumber.replace(/[^0-9]/g, '');
      return parseInt(numStr, 10) || 1000;
    });
    const maxNum = Math.max(...numbers, 1000);
    return `REP-${maxNum + 1}`;
  }, [tickets]);

  const closePasswordRecovery = () => {
    setPasswordRecoveryOpen(false);
    try {
      window.history.replaceState({}, '', window.location.pathname);
    } catch {
      // ignore history errors
    }
  };

  // Guest (demo) read-only guard: returns true when the action must be blocked.
  const guardGuestEdit = (): boolean => {
    if (!isGuest) return false;
    setGuestWarnOpen(true);
    return true;
  };

  const openNewTicket = () => {
    if (guardGuestEdit()) return;
    setTicketToEdit(null);
    setIsAddEditModalOpen(true);
  };

  const openEditTicket = (ticket: RepairItem) => {
    if (guardGuestEdit()) return;
    setTicketToEdit(ticket);
    setIsAddEditModalOpen(true);
  };

  const handleUpdateSettings = (next: ShopSettings) => {
    if (guardGuestEdit()) return;
    setShopSettings(next);
  };

  // Guest mode always reads the local demo data (never Supabase).
  const loadLocalDemoData = () => {
    const read = <T,>(key: string, fallback: T): T => {
      try {
        const saved = localStorage.getItem(key);
        return saved ? (JSON.parse(saved) as T) : fallback;
      } catch {
        return fallback;
      }
    };
    setTickets(read('mobile_repair_tickets_v2', initialTickets));
    setInventory(read('mobile_repair_inventory_v2', initialInventory));
    setExpenses(read('mobile_repair_expenses_v2', initialExpenses));
    setShopSettings(read('mobile_repair_settings_v2', initialShopSettings));
    setSuppliers(read('mobile_repair_suppliers_v2', initialSuppliers));
    setTechnicians(read('mobile_repair_technicians_v2', initialTechnicians));
  };

  const handleGuestLogin = () => {
    loadLocalDemoData();
    setCurrentUser({ name: 'زائر', email: 'guest@demo.local', shopName: shopSettings.shopName, role: 'guest' });
    setActiveTab('dashboard');
    setSplitView(false);
    setMobileDetailsOpen(false);
  };

  // Supabase sync helpers (no-ops in guest/landing mode).
  const technicianNameById = (id?: string) => technicians.find((t) => t.id === id)?.name;
  const replaceTempId = <T extends { id: string }>(
    setter: React.Dispatch<React.SetStateAction<T[]>>,
    tempId: string,
    realId: string
  ) => setter((prev) => prev.map((x) => (x.id === tempId ? { ...x, id: realId } : x)));
  const dbSyncFailed = (what: string) =>
    toast.error(`تعذّر حفظ ${what} في قاعدة البيانات. تحقق من الاتصال وحاول مجدداً.`, { id: `db-${what}` });

  const goCreateAccountFromGuest = () => {
    setGuestWarnOpen(false);
    localStorage.removeItem(AUTH_KEY);
    setCurrentUser(null);
    setActiveTab('dashboard');
    setAuthMode('register');
    setAuthModalOpen(true);
  };

  // Handlers
  const handleSaveTicket = (ticketData: Omit<RepairItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    if (guardGuestEdit()) return;
    const deposit = Number(ticketData.depositAmount || 0);
    const expected = Number(ticketData.expectedCost || 0);
    const remaining = Math.max(0, expected - deposit);

    if (ticketData.id) {
      const prevTicket = tickets.find((t) => t.id === ticketData.id);
      const becameReadyOnSave =
        !!prevTicket && ticketData.status === 'جاهز للتسليم' && prevTicket.status !== 'جاهز للتسليم';
      const updatedTicket: RepairItem = prevTicket
        ? (() => {
            const isDeliveredNow = ticketData.status === 'تم التسليم' && prevTicket.status !== 'تم التسليم';
            const expiry = isDeliveredNow && ticketData.warrantyPeriod && ticketData.warrantyPeriod !== 'بدون ضمان'
              ? calculateWarrantyExpiry(new Date(), ticketData.warrantyPeriod)
              : (ticketData.warrantyExpiryDate || prevTicket.warrantyExpiryDate);
            return {
              ...prevTicket,
              ...ticketData,
              depositAmount: deposit,
              remainingAmount: remaining,
              warrantyExpiryDate: expiry,
              updatedAt: new Date().toISOString(),
              deliveredAt: isDeliveredNow ? new Date().toISOString() : prevTicket.deliveredAt,
            } as RepairItem;
          })()
        : (ticketData as RepairItem);
      setTickets(prev => prev.map(t => (t.id === ticketData.id ? updatedTicket : t)));
      if (isSupabaseMode && sbProfile) {
        void updateTicket(updatedTicket, sbProfile.id, technicianNameById(updatedTicket.technicianId)).then((row) => {
          if (!row) dbSyncFailed('التذكرة');
        });
      }
      toast.success('تم تحديث بيانات التذكرة بنجاح');
      if (becameReadyOnSave && prevTicket) {
        openReadyWhatsApp({
          ...prevTicket,
          ...ticketData,
          depositAmount: deposit,
          remainingAmount: remaining,
        } as RepairItem);
      }
    } else {
      const expiry = ticketData.warrantyPeriod && ticketData.warrantyPeriod !== 'بدون ضمان'
        ? calculateWarrantyExpiry(new Date(), ticketData.warrantyPeriod)
        : undefined;

      const newTicket: RepairItem = {
        id: 'TICKET-' + Date.now(),
        ticketNumber: ticketData.ticketNumber,
        customerName: ticketData.customerName,
        customerPhone: ticketData.customerPhone,
        deviceBrand: ticketData.deviceBrand,
        deviceModel: ticketData.deviceModel,
        devicePasscode: ticketData.devicePasscode,
        technicianId: ticketData.technicianId,
        faultDescription: ticketData.faultDescription,
        expectedCost: expected,
        depositAmount: deposit,
        remainingAmount: remaining,
        sparePartsCost: ticketData.sparePartsCost,
        technicianNotes: ticketData.technicianNotes,
        status: ticketData.status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        batteryLevel: ticketData.batteryLevel,
        imei: ticketData.imei,
        warrantyPeriod: ticketData.warrantyPeriod,
        warrantyExpiryDate: expiry,
        conditionChecklist: ticketData.conditionChecklist,
        photos: ticketData.photos || [],
      };
      setTickets(prev => [newTicket, ...prev]);
      if (isSupabaseMode && sbProfile) {
        void insertTicket(newTicket, sbProfile.id, technicianNameById(newTicket.technicianId)).then((created) => {
          if (created) replaceTempId(setTickets, newTicket.id, created.id);
          else dbSyncFailed('التذكرة');
        });
      }
      toast.success(`تم إنشاء التذكرة بنجاح برقم ${newTicket.ticketNumber}`);
    }
  };

  const handleUpdateStatus = (ticketId: string, newStatus: RepairStatus) => {
    if (guardGuestEdit()) return;
    const target = tickets.find((t) => t.id === ticketId);
    const becameReady = !!target && newStatus === 'جاهز للتسليم' && target.status !== 'جاهز للتسليم';
    const updatedTicket: RepairItem | null = target
      ? (() => {
          const isDeliveredNow = newStatus === 'تم التسليم' && target.status !== 'تم التسليم';
          const expiry = isDeliveredNow && target.warrantyPeriod && target.warrantyPeriod !== 'بدون ضمان'
            ? calculateWarrantyExpiry(new Date(), target.warrantyPeriod)
            : target.warrantyExpiryDate;
          return {
            ...target,
            status: newStatus,
            warrantyExpiryDate: expiry,
            updatedAt: new Date().toISOString(),
            deliveredAt: isDeliveredNow ? new Date().toISOString() : target.deliveredAt,
          };
        })()
      : null;
    if (updatedTicket) {
      setTickets(prev => prev.map(t => (t.id === ticketId ? updatedTicket : t)));
      if (isSupabaseMode && sbProfile) {
        void updateTicket(updatedTicket, sbProfile.id, technicianNameById(updatedTicket.technicianId)).then((row) => {
          if (!row) dbSyncFailed('حالة التذكرة');
        });
      }
    }
    toast.success(`تم تحديث حالة التذكرة إلى: ${newStatus}`);
    if (becameReady && target) {
      openReadyWhatsApp({ ...target, status: newStatus });
    }
  };

  const handleDeleteTicket = (ticketId: string) => {
    if (guardGuestEdit()) return;
    setTickets(prev => prev.filter(t => t.id !== ticketId));
    if (isSupabaseMode) {
      void deleteTicket(ticketId).then((ok) => { if (!ok) dbSyncFailed('حذف التذكرة'); });
    }
    toast.success('تم حذف التذكرة بنجاح');
  };

  const handleAddInventoryItem = (item: Omit<InventoryItem, 'id'>) => {
    if (guardGuestEdit()) return;
    const newItem: InventoryItem = { id: 'INV-' + Date.now(), ...item };
    setInventory(prev => [newItem, ...prev]);
    if (isSupabaseMode && sbProfile) {
      void insertInventoryItem(item, sbProfile.id).then((created) => {
        if (created) replaceTempId(setInventory, newItem.id, created.id);
        else dbSyncFailed('قطعة الغيار');
      });
    }
    toast.success('تم إضافة قطعة الغيار للمخزون بنجاح');
  };

  const handleDeleteInventoryItem = (id: string) => {
    if (guardGuestEdit()) return;
    setInventory(prev => prev.filter(i => i.id !== id));
    if (isSupabaseMode) {
      void deleteInventoryItem(id).then((ok) => { if (!ok) dbSyncFailed('حذف القطعة'); });
    }
    toast.success('تم حذف القطعة من المخزون');
  };

  const handleAddExpense = (expense: Omit<ExpenseItem, 'id'>) => {
    if (guardGuestEdit()) return;
    const newExp: ExpenseItem = { id: 'EXP-' + Date.now(), ...expense };
    setExpenses(prev => [newExp, ...prev]);
    if (isSupabaseMode && sbProfile) {
      void insertExpense(expense, sbProfile.id).then((created) => {
        if (created) replaceTempId(setExpenses, newExp.id, created.id);
        else dbSyncFailed('المصروف');
      });
    }
    toast.success('تم تسجيل المصروف بنجاح');
  };

  const handleDeleteExpense = (id: string) => {
    if (guardGuestEdit()) return;
    setExpenses(prev => prev.filter(e => e.id !== id));
    if (isSupabaseMode) {
      void deleteExpense(id).then((ok) => { if (!ok) dbSyncFailed('حذف المصروف'); });
    }
    toast.success('تم حذف المصروف');
  };

  // Suppliers handlers
  const handleAddSupplier = (supplier: Omit<Supplier, 'id'>) => {
    if (guardGuestEdit()) return;
    const newSupplier: Supplier = {
      ...supplier,
      id: 'SUP-' + Date.now(),
      paidAmount: 0,
      remainingAmount: 0,
    };
    setSuppliers(prev => [...prev, newSupplier]);
    if (isSupabaseMode && sbProfile) {
      void insertSupplier(newSupplier, sbProfile.id).then((created) => {
        if (created) replaceTempId(setSuppliers, newSupplier.id, created.id);
        else dbSyncFailed('المورد');
      });
    }
    toast.success('تم إضافة المورد بنجاح');
  };

  const handleAddPurchase = (supplierId: string, amount: number, method: 'آجل' | 'نقداً') => {
    if (guardGuestEdit()) return;
    const current = suppliers.find((s) => s.id === supplierId);
    if (!current) return;
    const updated: Supplier = {
      ...current,
      purchaseAmount: current.purchaseAmount + amount,
      remainingAmount: current.remainingAmount + amount,
    };
    setSuppliers(prev => prev.map(s => (s.id === supplierId ? updated : s)));
    if (isSupabaseMode) {
      void updateSupplier(updated).then((ok) => { if (!ok) dbSyncFailed('فاتورة الشراء'); });
    }
    toast.success(`تم تسجيل فاتورة شراء ${amount} ${currencySymbol} من المورد`);
  };

  const handleRecordPayment = (supplierId: string, amount: number) => {
    if (guardGuestEdit()) return;
    const current = suppliers.find((s) => s.id === supplierId);
    if (!current) return;
    const paidAmount = current.paidAmount + amount;
    const updated: Supplier = {
      ...current,
      paidAmount,
      remainingAmount: Math.max(0, current.purchaseAmount - paidAmount),
    };
    setSuppliers(prev => prev.map(s => (s.id === supplierId ? updated : s)));
    if (isSupabaseMode) {
      void updateSupplier(updated).then((ok) => { if (!ok) dbSyncFailed('دفعة المورد'); });
    }
    toast.success(`تم تسجيل دفعة بقيمة ${amount} ${currencySymbol}`);
  };

  const handleDeleteSupplier = (id: string) => {
    if (guardGuestEdit()) return;
    setSuppliers(prev => prev.filter(s => s.id !== id));
    if (isSupabaseMode) {
      void deleteSupplier(id).then((ok) => { if (!ok) dbSyncFailed('حذف المورد'); });
    }
    toast.success('تم حذف المورد');
  };

  // Technicians handlers
  const handleAddTechnician = (tech: Omit<Technician, 'id'>) => {
    if (guardGuestEdit()) return;
    const newTech: Technician = {
      ...tech,
      id: 'TECH-' + Date.now(),
    };
    setTechnicians(prev => [...prev, newTech]);
    if (isSupabaseMode && sbProfile) {
      void insertTechnician(tech, sbProfile.id).then((created) => {
        if (created) replaceTempId(setTechnicians, newTech.id, created.id);
        else dbSyncFailed('الفني');
      });
    }
    toast.success('تم إضافة الفني بنجاح');
  };

  const handleDeleteTechnician = (id: string) => {
    if (guardGuestEdit()) return;
    setTechnicians(prev => prev.filter(t => t.id !== id));
    if (isSupabaseMode) {
      void deleteTechnician(id).then((ok) => { if (!ok) dbSyncFailed('حذف الفني'); });
    }
    toast.success('تم حذف الفني');
  };

  const handleLogout = async () => {
    resolvedUserIdRef.current = null;
    setSbProfile(null);
    try {
      await supabase.auth.signOut();
    } catch {
      // session may already be gone - continue local cleanup
    }
    localStorage.removeItem(AUTH_KEY);
    setCurrentUser(null);
    setActiveTab('dashboard');
    setGuestWarnOpen(false);
    toast.success('تم تسجيل الخروج بنجاح');
  };

  const passwordRecoveryModal = (
    <SetNewPasswordModal
      isOpen={passwordRecoveryOpen}
      onClose={closePasswordRecovery}
      onComplete={closePasswordRecovery}
    />
  );

  // While the Supabase session is being resolved, show a loading screen
  // (except on the public tracking view, which loads on its own).
  if (!authChecked && !forcePublicTracking) {
    return (
      <div className="flex-1 min-h-0 w-full bg-background text-foreground flex items-center justify-center p-4" dir="rtl">
        <div className="text-center space-y-3">
          <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
          <p className="text-sm font-bold text-muted-foreground">جارٍ الاتصال بقاعدة البيانات وتحميل جلستك…</p>
        </div>
      </div>
    );
  }

  // If not logged in and not explicitly viewing tracking, show Landing Page
  if (!currentUser && activeTab !== 'tracking') {
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
      <div className="flex-1 flex flex-col min-h-0 w-full bg-background text-foreground font-sans" dir={shopSettings.language === 'en' ? 'ltr' : 'rtl'}>
        <Toaster position="top-center" richColors />
        <LandingPage
          onOpenLogin={() => { setAuthMode('login'); setAuthModalOpen(true); }}
          onOpenRegister={() => { setAuthMode('register'); setAuthModalOpen(true); }}
          onOpenTracking={() => setActiveTab('tracking')}
          onGuestMode={handleGuestLogin}
        />
        <AuthModal
          isOpen={authModalOpen}
          mode={authMode}
          onClose={() => setAuthModalOpen(false)}
          onLoginSuccess={(user) => {
            // The Supabase auth-state listener resolves the workshop profile
            // and loads its data; here we just enter the console.
            setCurrentUser(user);
            if (user.countryId) setShopSettings((prev) => ({ ...prev, countryId: user.countryId }));
            setActiveTab('dashboard');
            // Deterministically sync the Supabase profile (covers the fresh
            // registration race where the auth event fired before the
            // workshop row existed).
            if (user.workshopId && user.role === 'workshop') {
              void fetchWorkshopById(user.workshopId).then((fresh) => {
                if (!fresh) return;
                setSbProfile(fresh);
                setWorkshops((prev) =>
                  prev.some((w) => w.id === fresh.id) ? prev.map((w) => (w.id === fresh.id ? fresh : w)) : [fresh]
                );
              });
            }
          }}
          onGuestLogin={handleGuestLogin}
        />
        {passwordRecoveryModal}
      </div>
      </AppSettingsProvider>
    );
  }

  // Isolated public tracking view for customers: no nav, no login/register access.
  // Forced whenever the URL carries a tracking link (?track=... or ?page=track),
  // even if a staff session exists in this browser.
  if ((!currentUser || forcePublicTracking) && activeTab === 'tracking') {
    const pubIsEn = shopSettings.language === 'en';
    const pubIsDark = getThemePreset(shopSettings.themePreset).dark;
    const pubShopName = publicShopInfo?.shopName || shopSettings.shopName;
    const pubShopPhone = publicShopInfo?.shopPhone || shopSettings.shopPhone;
    const pubShopAddress = publicShopInfo?.shopAddress || shopSettings.shopAddress;
    const pubShopWhatsApp = pubShopPhone
      ? normalizePhoneForWhatsApp(pubShopPhone, publicShopInfo?.countryId || shopSettings.countryId)
      : '';
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
      <div className="flex-1 min-h-0 w-full bg-background text-foreground flex flex-col" dir={pubIsEn ? 'ltr' : 'rtl'}>
        <Toaster position="top-center" richColors />
        {/* Customer-only header: shop identity (non-clickable) + theme/language toggles only */}
        <header className="sticky top-0 z-40 bg-card/90 backdrop-blur border-b border-border shadow-xs">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <BrandLogo size="md" />
              <p className="text-[11px] text-muted-foreground truncate max-w-[180px] sm:max-w-none">
                {pubShopName} — {pubIsEn ? 'Repair status tracking' : 'نظام تتبع حالة الصيانة'}
              </p>
            </div>
            <div className="ms-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShopSettings((prev) => ({ ...prev, themePreset: pubIsDark ? 'tech-blue' : 'charcoal' }))}
                title={pubIsEn ? 'Toggle dark/light mode' : 'تبديل الوضع الليلي/النهاري'}
                className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
              >
                {pubIsDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setShopSettings((prev) => ({ ...prev, language: prev.language === 'en' ? 'ar' : 'en' }))}
                title={pubIsEn ? 'Switch to Arabic' : 'Switch to English'}
                className="h-9 px-3 rounded-xl bg-muted border border-border flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
              >
                <Globe className="w-4 h-4" />
                {pubIsEn ? 'عربي' : 'EN'}
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 max-w-4xl mx-auto w-full">
          <TrackingTab
            tickets={[]}
            shopSettings={{
              ...shopSettings,
              shopName: pubShopName,
              shopPhone: pubShopPhone,
              shopAddress: pubShopAddress,
              countryId: publicShopInfo?.countryId || shopSettings.countryId,
            }}
            initialQuery={trackingInitialQuery}
            onSearchTicket={async (q) => searchPublicTickets(q)}
            onFoundShopInfo={setPublicShopInfo}
          />
        </main>
        <footer className="p-5 text-center border-t border-border space-y-3">
          <div className="text-[11px] text-muted-foreground space-y-1">
            {pubShopAddress ? <p>{pubShopAddress}</p> : null}
            {pubShopPhone ? (
              <p dir="ltr" className="font-mono">{pubShopPhone}</p>
            ) : null}
          </div>
          {pubShopWhatsApp ? (
            <a
              href={`https://wa.me/${pubShopWhatsApp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-2xl font-bold text-sm transition-all shadow-md shadow-emerald-600/25 active:scale-95"
            >
              <MessageCircle className="w-4 h-4" />
              {pubIsEn ? 'Contact the shop on WhatsApp' : 'تواصل واتساب مع الورشة'}
            </a>
          ) : null}
        </footer>
      </div>
      </AppSettingsProvider>
    );
  }

  // Subscription gate: pending / suspended / expired workshop accounts cannot enter the console.
  const myWorkshop =
    currentUser?.role === 'workshop'
      ? workshops.find(
          (w) =>
            (currentUser.workshopId && w.id === currentUser.workshopId) ||
            w.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase()
        ) ||
        (sbProfile && sbProfile.role === 'workshop' && (!currentUser.workshopId || sbProfile.id === currentUser.workshopId)
          ? sbProfile
          : undefined)
      : undefined;

  // Smart waiting screen for pending workshops: auto-polls Supabase every 10s
  // (handled inside the component) + manual refresh; forwards to the
  // dashboard automatically the moment the admin activates the account.
  if (currentUser?.role === 'workshop' && myWorkshop && myWorkshop.status === 'pending') {
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
        <PendingApprovalScreen
          shopName={myWorkshop.shopName}
          ownerName={myWorkshop.ownerName}
          supportPhone={supportPhone}
          onCheckStatus={handleCheckWorkshopStatus}
          onLogout={handleLogout}
        />
        {passwordRecoveryModal}
        <Toaster position="top-center" richColors />
      </AppSettingsProvider>
    );
  }

  if (currentUser?.role === 'workshop' && myWorkshop && (myWorkshop.status !== 'active' || isSubscriptionExpired(myWorkshop))) {
    const gateTitle =
      myWorkshop.status === 'pending'
        ? 'حسابك قيد المراجعة والتفعيل'
        : myWorkshop.status === 'suspended'
          ? 'تم إيقاف حساب ورشتك'
          : 'انتهى اشتراكك';
    const gateMessage =
      myWorkshop.status === 'pending'
        ? 'تم استلام طلب إنشاء حسابك بنجاح، حسابك قيد المراجعة والتفعيل من قبل الإدارة. سيتم إتاحة الدخول إلى لوحة تحكم ورشتك فور اعتماد الطلب.'
        : myWorkshop.status === 'suspended'
          ? 'تم إيقاف حساب ورشتك من قبل إدارة المنصة. يرجى التواصل مع الإدارة لمعرفة التفاصيل واستعادة الحساب.'
          : 'انتهى اشتراكك، يرجى التواصل مع الإدارة للتجديد.';
    const waText = encodeURIComponent(
      `مرحباً إدارة منصة مدير الورشة، أرغب في تجديد اشتراك ورشتي (${myWorkshop.shopName}) والمتابعة معكم.`
    );
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
        <div className="flex-1 min-h-0 w-full bg-background text-foreground flex items-center justify-center p-4" dir={shopSettings.language === 'en' ? 'ltr' : 'rtl'}>
          <Toaster position="top-center" richColors />
          <div className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl p-8 text-center space-y-5">
            <div className="w-20 h-20 rounded-full bg-rose-100 dark:bg-rose-950/50 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-10 h-10 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-black text-foreground">{gateTitle}</h2>
              <p className="text-sm text-muted-foreground font-semibold">{myWorkshop.shopName}</p>
              <p className="text-sm text-muted-foreground leading-relaxed">{gateMessage}</p>
            </div>
            <a
              href={`https://wa.me/${supportPhone}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all active:scale-98"
            >
              <MessageCircle className="w-5 h-5" />
              التواصل مع الإدارة عبر واتساب للتجديد
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-3 rounded-2xl bg-muted text-foreground font-bold text-sm hover:bg-muted/70 transition-all"
            >
              تسجيل الخروج والعودة لصفحة الدخول
            </button>
          </div>
        </div>
        {passwordRecoveryModal}
      </AppSettingsProvider>
    );
  }

  // Logged-in Management Console with Top Navigation Bar
  // Extract tab content to reuse in split view
  const tabContent = (
    <>
      {activeTab === 'dashboard' && (
        <DashboardTab
          tickets={tickets}
          inventory={inventory}
          expenses={expenses}
          onOpenAddModal={openNewTicket}
          onSelectTicket={openEditTicket}
          onSelectTicketForSplit={handleSelectTicketForSplit}
          onPrintReceipt={(ticket) => {
            setTicketToPrint(ticket);
            setIsPrintModalOpen(true);
          }}
          onPrintSticker={(ticket) => {
            setTicketForSticker(ticket);
            setIsStickerModalOpen(true);
          }}
          onSendWhatsApp={(ticket) => {
            setTicketForWhatsApp(ticket);
            setIsWhatsAppModalOpen(true);
          }}
          onChangeTab={setActiveTab}
          onGoToTickets={(status) => {
            setTicketStatusFilter(status);
            setActiveTab('tickets');
          }}
        />
      )}

      {activeTab === 'tickets' && (
        <TicketsTab
          tickets={tickets}
          onOpenAddModal={openNewTicket}
          onUpdateStatus={handleUpdateStatus}
          onDeleteTicket={handleDeleteTicket}
          onSelectTicket={openEditTicket}
          onSelectTicketForSplit={handleSelectTicketForSplit}
          onPrintReceipt={(ticket) => {
            setTicketToPrint(ticket);
            setIsPrintModalOpen(true);
          }}
          onPrintSticker={(ticket) => {
            setTicketForSticker(ticket);
            setIsStickerModalOpen(true);
          }}
          onSendWhatsApp={(ticket) => {
            setTicketForWhatsApp(ticket);
            setIsWhatsAppModalOpen(true);
          }}
          onOpenTracking={(ticketNum) => {
            setTrackingInitialQuery(ticketNum);
            setActiveTab('tracking');
          }}
          statusFilter={ticketStatusFilter}
          onStatusFilterChange={setTicketStatusFilter}
          ticketClickSelectsOnly={splitView || isMobile}
          technicians={technicians}
          isGuestMode={isGuest}
          onBeforeExport={() => guardGuestEdit()}
        />
      )}

      {activeTab === 'inventory' && (
        <InventoryTab
          inventory={inventory}
          expenses={expenses}
          tickets={tickets}
          onAddInventoryItem={handleAddInventoryItem}
          onDeleteInventoryItem={handleDeleteInventoryItem}
          onAddExpense={handleAddExpense}
          onDeleteExpense={handleDeleteExpense}
        />
      )}

      {activeTab === 'suppliers' && (
        <SuppliersTab
          suppliers={suppliers}
          onAddSupplier={handleAddSupplier}
          onAddPurchase={handleAddPurchase}
          onRecordPayment={handleRecordPayment}
          onDeleteSupplier={handleDeleteSupplier}
        />
      )}

      {activeTab === 'technicians' && (
        <TechniciansTab
          technicians={technicians}
          tickets={tickets}
          onAddTechnician={handleAddTechnician}
          onDeleteTechnician={handleDeleteTechnician}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsTab
          tickets={tickets}
          expenses={expenses}
          shopSettings={shopSettings}
          technicians={technicians}
          isGuestMode={isGuest}
          onBeforeExport={() => guardGuestEdit()}
        />
      )}

      {activeTab === 'community' && (
        <CommunityTab
          myUserId={sbProfile?.userId || null}
          myWorkshopId={sbProfile?.id || currentUser?.workshopId || null}
          authorName={currentUser?.name || sbProfile?.ownerName || ''}
          shopName={myWorkshop?.shopName || currentUser?.shopName || shopSettings.shopName}
          countryId={shopSettings.countryId || 'SA'}
          isSuperAdmin={isSuperAdmin}
          isGuestMode={isGuest}
          onBeforeGuestAction={() => guardGuestEdit()}
        />
      )}

      {activeTab === 'tracking' && (
        <TrackingTab
          tickets={tickets}
          shopSettings={shopSettings}
          initialQuery={trackingInitialQuery}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsTab
          shopSettings={shopSettings}
          onUpdateSettings={handleUpdateSettings}
          onSaveSettings={handleSaveSettingsExplicit}
          onChangePassword={currentUser?.role === 'workshop' ? handleChangeWorkshopPassword : undefined}
          tickets={tickets}
          inventory={inventory}
          expenses={expenses}
          suppliers={suppliers}
          technicians={technicians}
          isGuestMode={isGuest}
          onBeforeBackup={() => guardGuestEdit()}
        />
      )}

      {activeTab === 'superadmin' && isSuperAdmin && (
        <SuperAdminPanel
          workshops={workshops}
          onUpdateWorkshops={handleUpdateWorkshops}
          superAdminProfile={superAdminProfile}
          onSaveSuperAdminProfile={handleSaveSuperAdminProfile}
          verifyCurrentPassword={isSupabaseMode ? handleVerifySuperAdminPassword : undefined}
          onWorkshopUpdate={handleWorkshopPatch}
          onRefreshWorkshops={handleRefreshWorkshops}
        />
      )}
    </>
  );

  return (
    <AppSettingsProvider settings={shopSettings} onUpdateSettings={handleUpdateSettings}>
    <div className="flex-1 min-h-0 w-full bg-background text-foreground flex flex-col font-sans" dir={shopSettings.language === 'en' ? 'ltr' : 'rtl'}>
      <Toaster position="top-center" richColors />

      <TopNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        shopSettings={shopSettings}
        currentUser={currentUser}
        onLogout={handleLogout}
        splitView={splitView}
        onToggleSplit={() => setSplitView((v) => !v)}
        splitRatio={splitRatio}
        onSetSplitRatio={setSplitRatio}
        onCloseSplit={() => setSplitView(false)}
        isSuperAdmin={isSuperAdmin}
        communityBadgeCount={communityBadgeCount}
      />

      {isSupabaseMode && dataLoading && (
        <div className="bg-primary/10 border-b border-primary/20">
          <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-primary">جارٍ تحميل بيانات ورشتك من قاعدة البيانات…</p>
          </div>
        </div>
      )}

      {isGuest && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900">
          <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center gap-2 sm:gap-3">
            <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 flex-1 min-w-[200px]">
              أنت تتصفح النظام في وضع الزائر (للقراءة فقط) — أنشئ حساباً لورشتك للبدء في تسجيل بياناتك
            </p>
            <button
              type="button"
              onClick={goCreateAccountFromGuest}
              className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white px-4 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
            >
              <UserPlus className="w-3.5 h-3.5" />
              إنشاء حساب لورشتك
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {splitView && !isMobile ? (
          <>
            {/* Right pane: main tab content (60% or 50%) */}
            <div className={`min-w-0 flex flex-col ${splitRatio === '60-40' ? 'w-full lg:w-[60%]' : 'w-full lg:w-1/2'}`}>
              <div className="flex-1 overflow-y-auto p-6 lg:p-10">
                <div className="max-w-6xl mx-auto">{tabContent}</div>
              </div>
            </div>

            {/* Left pane: Details & Quick Actions (40% or 50%) */}
            <div className={`min-w-0 border-s border-border ${splitRatio === '60-40' ? 'w-full lg:w-[40%]' : 'w-full lg:w-1/2'}`}>
              <div className="h-full overflow-y-auto">
                <SplitDetailsPane
                  tickets={tickets}
                  selectedTicketId={selectedTicketId}
                  onSelectTicket={setSelectedTicketId}
                  onUpdateStatus={handleUpdateStatus}
                  onSendWhatsApp={(ticket) => {
                    setTicketForWhatsApp(ticket);
                    setIsWhatsAppModalOpen(true);
                  }}
                  onPrintReceipt={(ticket) => {
                    setTicketToPrint(ticket);
                    setIsPrintModalOpen(true);
                  }}
                  technicians={technicians}
                />
              </div>
            </div>
          </>
        ) : (
          <main className="flex-1 p-6 lg:p-10 overflow-y-auto">
            <div className="max-w-6xl mx-auto">{tabContent}</div>
          </main>
        )}
      </div>

      {/* Mobile ticket details modal (replaces split pane on small screens) */}
      {mobileDetailsOpen && (
        <div className="fixed inset-0 z-[70] bg-background overflow-y-auto lg:hidden animate-in fade-in">
          <div className="sticky top-0 z-10 bg-card border-b border-border px-4 py-3 flex items-center justify-between">
            <span className="font-extrabold text-foreground">تفاصيل التذكرة</span>
            <button
              onClick={() => setMobileDetailsOpen(false)}
              className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center text-foreground"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4">
            <SplitDetailsPane
              tickets={tickets}
              selectedTicketId={selectedTicketId}
              onSelectTicket={setSelectedTicketId}
              onUpdateStatus={handleUpdateStatus}
              onSendWhatsApp={(ticket) => {
                setMobileDetailsOpen(false);
                setTicketForWhatsApp(ticket);
                setIsWhatsAppModalOpen(true);
              }}
              onPrintReceipt={(ticket) => {
                setMobileDetailsOpen(false);
                setTicketToPrint(ticket);
                setIsPrintModalOpen(true);
              }}
              technicians={technicians}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <AddEditTicketModal
        isOpen={isAddEditModalOpen}
        onClose={() => setIsAddEditModalOpen(false)}
        onSave={handleSaveTicket}
        ticketToEdit={ticketToEdit}
        nextTicketNumber={nextTicketNumber}
        existingTickets={tickets}
        technicians={technicians}
      />

      <PrintReceiptModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        ticket={ticketToPrint}
        shopSettings={shopSettings}
      />

      <DeviceStickerModal
        isOpen={isStickerModalOpen}
        onClose={() => setIsStickerModalOpen(false)}
        ticket={ticketForSticker}
        shopSettings={shopSettings}
      />

      <WhatsAppModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        ticket={ticketForWhatsApp}
        shopSettings={shopSettings}
      />

      {passwordRecoveryModal}

      {/* Guest read-only warning modal */}
      {guestWarnOpen && (
        <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl p-7 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8 text-amber-600 dark:text-amber-400" />
            </div>
            <div className="space-y-2">
              <h3 className="font-black text-xl text-foreground">وضع الزائر — للقراءة فقط</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                لا يمكنك إضافة أو تعديل أو حذف أو تصدير أي بيانات (تذاكر، مخزون، موردين، إعدادات، نسخ احتياطية) أثناء تصفحك كزائر.
                أنشئ حساباً جديداً لورشتك لتفعيل الصلاحيات الكاملة والبدء في تسجيل بياناتك الحقيقية.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={goCreateAccountFromGuest}
                className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98"
              >
                <UserPlus className="w-5 h-5" />
                إنشاء حساب جديد لورشتك
              </button>
              <button
                type="button"
                onClick={() => setGuestWarnOpen(false)}
                className="w-full py-3 rounded-2xl bg-muted text-foreground font-bold text-sm hover:bg-muted/70 transition-all"
              >
                متابعة التصفح كزائر
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </AppSettingsProvider>
  );
}
