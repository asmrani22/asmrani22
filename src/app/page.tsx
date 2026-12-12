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
import {
  AUTH_KEY,
  SuperAdminProfile,
  WorkshopAccount,
  ensureLegacyWorkshop,
  getPlatformSupportPhone,
  isSubscriptionExpired,
  isSuperAdminEmail,
  loadSuperAdminProfile,
  loadWorkshops,
  saveSuperAdminProfile,
  saveWorkshops,
} from '@/lib/platform';
import TopNavbar from '@/components/TopNavbar';
import { AppSettingsProvider } from '@/lib/AppSettingsContext';
import { applyThemeVars, getThemePreset } from '@/lib/theme';
import { X, Wrench, Sun, Moon, Globe, MessageCircle, Eye, Lock, UserPlus, AlertTriangle } from 'lucide-react';
import { getCountry, normalizePhoneForWhatsApp } from '@/lib/countries';
import SplitDetailsPane from '@/components/SplitDetailsPane';
import DashboardTab from '@/components/DashboardTab';
import TicketsTab from '@/components/TicketsTab';
import InventoryTab from '@/components/InventoryTab';
import SettingsTab from '@/components/SettingsTab';
import ReportsTab from '@/components/ReportsTab';
import TrackingTab from '@/components/TrackingTab';
import AddEditTicketModal from '@/components/AddEditTicketModal';
import PrintReceiptModal from '@/components/PrintReceiptModal';
import DeviceStickerModal from '@/components/DeviceStickerModal';
import WhatsAppModal from '@/components/WhatsAppModal';
import { Toaster, toast } from 'sonner';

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
  const [superAdminProfile, setSuperAdminProfile] = useState<SuperAdminProfile>(() => loadSuperAdminProfile());

  const isGuest = currentUser?.role === 'guest';
  const isSuperAdmin = currentUser?.role === 'superadmin' || isSuperAdminEmail(currentUser?.email);

  // Upgrade pre-multi-tenant sessions to workshop accounts (grandfathering).
  useEffect(() => {
    if (!currentUser || currentUser.role) return;
    if (isSuperAdminEmail(currentUser.email)) {
      setCurrentUser({ ...currentUser, role: 'superadmin' });
      return;
    }
    const acc = ensureLegacyWorkshop(currentUser);
    setWorkshops(loadWorkshops());
    setCurrentUser({ ...currentUser, role: 'workshop', workshopId: acc.id, subscriptionEndsAt: acc.subscriptionEndsAt });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh the workshops registry whenever the auth modal closes (registrations happen there).
  useEffect(() => {
    if (!authModalOpen) setWorkshops(loadWorkshops());
  }, [authModalOpen]);

  const handleUpdateWorkshops = (next: WorkshopAccount[]) => {
    setWorkshops(next);
    saveWorkshops(next);
  };

  const handleSaveSuperAdminProfile = (profile: SuperAdminProfile) => {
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
  };

  const handleChangeWorkshopPassword = (
    currentPassword: string,
    newPassword: string
  ): { ok: boolean; error?: string } => {
    if (!currentUser || currentUser.role !== 'workshop') {
      return { ok: false, error: 'هذه الميزة متاحة فقط لأصحاب الورش المسجلين في المنصة' };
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

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('mobile_repair_tickets_v2', JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_inventory_v2', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_expenses_v2', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_settings_v2', JSON.stringify(shopSettings));
  }, [shopSettings]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_suppliers_v2', JSON.stringify(suppliers));
  }, [suppliers]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_technicians_v2', JSON.stringify(technicians));
  }, [technicians]);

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

  const handleGuestLogin = () => {
    setCurrentUser({ name: 'زائر', email: 'guest@demo.local', shopName: shopSettings.shopName, role: 'guest' });
    setActiveTab('dashboard');
    setSplitView(false);
    setMobileDetailsOpen(false);
  };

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
      setTickets(prev => prev.map(t => {
        if (t.id === ticketData.id) {
          const isDeliveredNow = ticketData.status === 'تم التسليم' && t.status !== 'تم التسليم';
          const expiry = isDeliveredNow && ticketData.warrantyPeriod && ticketData.warrantyPeriod !== 'بدون ضمان'
            ? calculateWarrantyExpiry(new Date(), ticketData.warrantyPeriod)
            : (ticketData.warrantyExpiryDate || t.warrantyExpiryDate);

          return {
            ...t,
            ...ticketData,
            depositAmount: deposit,
            remainingAmount: remaining,
            warrantyExpiryDate: expiry,
            updatedAt: new Date().toISOString(),
            deliveredAt: isDeliveredNow ? new Date().toISOString() : t.deliveredAt,
          };
        }
        return t;
      }));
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
      toast.success(`تم إنشاء التذكرة بنجاح برقم ${newTicket.ticketNumber}`);
    }
  };

  const handleUpdateStatus = (ticketId: string, newStatus: RepairStatus) => {
    if (guardGuestEdit()) return;
    const target = tickets.find((t) => t.id === ticketId);
    const becameReady = !!target && newStatus === 'جاهز للتسليم' && target.status !== 'جاهز للتسليم';
    setTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        const isDeliveredNow = newStatus === 'تم التسليم' && t.status !== 'تم التسليم';
        const expiry = isDeliveredNow && t.warrantyPeriod && t.warrantyPeriod !== 'بدون ضمان'
          ? calculateWarrantyExpiry(new Date(), t.warrantyPeriod)
          : t.warrantyExpiryDate;

        return {
          ...t,
          status: newStatus,
          warrantyExpiryDate: expiry,
          updatedAt: new Date().toISOString(),
          deliveredAt: isDeliveredNow ? new Date().toISOString() : t.deliveredAt,
        };
      }
      return t;
    }));
    toast.success(`تم تحديث حالة التذكرة إلى: ${newStatus}`);
    if (becameReady && target) {
      openReadyWhatsApp({ ...target, status: newStatus });
    }
  };

  const handleDeleteTicket = (ticketId: string) => {
    if (guardGuestEdit()) return;
    setTickets(prev => prev.filter(t => t.id !== ticketId));
    toast.success('تم حذف التذكرة بنجاح');
  };

  const handleAddInventoryItem = (item: Omit<InventoryItem, 'id'>) => {
    if (guardGuestEdit()) return;
    const newItem: InventoryItem = { id: 'INV-' + Date.now(), ...item };
    setInventory(prev => [newItem, ...prev]);
    toast.success('تم إضافة قطعة الغيار للمخزون بنجاح');
  };

  const handleDeleteInventoryItem = (id: string) => {
    if (guardGuestEdit()) return;
    setInventory(prev => prev.filter(i => i.id !== id));
    toast.success('تم حذف القطعة من المخزون');
  };

  const handleAddExpense = (expense: Omit<ExpenseItem, 'id'>) => {
    if (guardGuestEdit()) return;
    const newExp: ExpenseItem = { id: 'EXP-' + Date.now(), ...expense };
    setExpenses(prev => [newExp, ...prev]);
    toast.success('تم تسجيل المصروف بنجاح');
  };

  const handleDeleteExpense = (id: string) => {
    if (guardGuestEdit()) return;
    setExpenses(prev => prev.filter(e => e.id !== id));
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
    toast.success('تم إضافة المورد بنجاح');
  };

  const handleAddPurchase = (supplierId: string, amount: number, method: 'آجل' | 'نقداً') => {
    if (guardGuestEdit()) return;
    setSuppliers(prev => prev.map(s => {
      if (s.id === supplierId) {
        return {
          ...s,
          purchaseAmount: s.purchaseAmount + amount,
          remainingAmount: s.remainingAmount + amount,
        };
      }
      return s;
    }));
    toast.success(`تم تسجيل فاتورة شراء ${amount} ${currencySymbol} من المورد`);
  };

  const handleRecordPayment = (supplierId: string, amount: number) => {
    if (guardGuestEdit()) return;
    setSuppliers(prev => prev.map(s => {
      if (s.id === supplierId) {
        const paidAmount = s.paidAmount + amount;
        return {
          ...s,
          paidAmount,
          remainingAmount: Math.max(0, s.purchaseAmount - paidAmount),
        };
      }
      return s;
    }));
    toast.success(`تم تسجيل دفعة بقيمة ${amount} ${currencySymbol}`);
  };

  const handleDeleteSupplier = (id: string) => {
    if (guardGuestEdit()) return;
    setSuppliers(prev => prev.filter(s => s.id !== id));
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
    toast.success('تم إضافة الفني بنجاح');
  };

  const handleDeleteTechnician = (id: string) => {
    if (guardGuestEdit()) return;
    setTechnicians(prev => prev.filter(t => t.id !== id));
    toast.success('تم حذف الفني');
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_KEY);
    setCurrentUser(null);
    setGuestWarnOpen(false);
    toast.success('تم تسجيل الخروج بنجاح');
  };

  // If not logged in and not explicitly viewing tracking, show Landing Page
  if (!currentUser && activeTab !== 'tracking') {
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
      <div className="min-h-screen bg-background text-foreground font-sans" dir={shopSettings.language === 'en' ? 'ltr' : 'rtl'}>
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
            setWorkshops(loadWorkshops());
            setCurrentUser(user);
            if (user.countryId) setShopSettings((prev) => ({ ...prev, countryId: user.countryId }));
            setActiveTab('dashboard');
          }}
          onGuestLogin={handleGuestLogin}
        />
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
    const pubShopWhatsApp = shopSettings.shopPhone
      ? normalizePhoneForWhatsApp(shopSettings.shopPhone, shopSettings.countryId)
      : '';
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
      <div className="min-h-screen bg-background text-foreground flex flex-col" dir={pubIsEn ? 'ltr' : 'rtl'}>
        <Toaster position="top-center" richColors />
        {/* Customer-only header: shop identity (non-clickable) + theme/language toggles only */}
        <header className="sticky top-0 z-40 bg-card/90 backdrop-blur border-b border-border shadow-xs">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg leading-tight truncate text-foreground">
                {shopSettings.shopName}
              </h1>
              <p className="text-[11px] text-muted-foreground">{pubIsEn ? 'Repair status tracking' : 'نظام تتبع حالة الصيانة'}</p>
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
            tickets={tickets}
            shopSettings={shopSettings}
            initialQuery={trackingInitialQuery}
          />
        </main>
        <footer className="p-5 text-center border-t border-border space-y-3">
          <div className="text-[11px] text-muted-foreground space-y-1">
            {shopSettings.shopAddress ? <p>{shopSettings.shopAddress}</p> : null}
            {shopSettings.shopPhone ? (
              <p dir="ltr" className="font-mono">{shopSettings.shopPhone}</p>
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
        )
      : undefined;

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
      `مرحباً إدارة منصة سيلز فون، أرغب في تجديد اشتراك ورشتي (${myWorkshop.shopName}) والمتابعة معكم.`
    );
    return (
      <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4" dir={shopSettings.language === 'en' ? 'ltr' : 'rtl'}>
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
              href={`https://wa.me/${getPlatformSupportPhone()}?text=${waText}`}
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
          onChangePassword={currentUser?.role === 'workshop' ? handleChangeWorkshopPassword : undefined}
        />
      )}

      {activeTab === 'superadmin' && isSuperAdmin && (
        <SuperAdminPanel
          workshops={workshops}
          onUpdateWorkshops={handleUpdateWorkshops}
          superAdminProfile={superAdminProfile}
          onSaveSuperAdminProfile={handleSaveSuperAdminProfile}
        />
      )}
    </>
  );

  return (
    <AppSettingsProvider settings={shopSettings} onUpdateSettings={handleUpdateSettings}>
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans" dir={shopSettings.language === 'en' ? 'ltr' : 'rtl'}>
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
      />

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
                لا يمكنك إضافة أو تعديل أو حذف أي بيانات (تذاكر، مخزون، موردين، إعدادات) أثناء تصفحك كزائر.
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
