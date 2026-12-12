import React, { useState, useEffect } from 'react';
import {
  Wrench,
  LayoutDashboard,
  Ticket,
  Package,
  Users,
  UserCheck,
  BarChart3,
  Search,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Columns2,
} from 'lucide-react';
import { ShopSettings } from '@/types/repair';

interface TopNavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  shopSettings: ShopSettings;
  currentUser: { name: string; email: string; shopName: string } | null;
  onLogout: () => void;
  splitView: boolean;
  onToggleSplit: () => void;
  splitRatio: '50-50' | '60-40';
  onSetSplitRatio: (ratio: '50-50' | '60-40') => void;
  onCloseSplit: () => void;
}

const navItems = [
  { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
  { id: 'tickets', label: 'تذاكر الصيانة', icon: Ticket },
  { id: 'inventory', label: 'المخزون والمصروفات', icon: Package },
  { id: 'suppliers', label: 'دفتر الموردين / التجار', icon: Users },
  { id: 'technicians', label: 'الفنيين والعمولات', icon: UserCheck },
  { id: 'reports', label: 'التقارير المالية', icon: BarChart3 },
  { id: 'tracking', label: 'تتبع جهازك (عام)', icon: Search },
  { id: 'settings', label: 'إعدادات الورشة', icon: Settings },
];

export default function TopNavbar({
  activeTab,
  setActiveTab,
  shopSettings,
  currentUser,
  onLogout,
  splitView,
  onToggleSplit,
  splitRatio,
  onSetSplitRatio,
  onCloseSplit,
}: TopNavbarProps) {
  const [isDark, setIsDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      setIsDark(document.documentElement.classList.contains('dark'));
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle('dark', next);
    setIsDark(next);
  };

  const renderNavItem = (item: (typeof navItems)[number]) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        key={item.id}
        onClick={() => {
          setActiveTab(item.id);
          setMobileMenuOpen(false);
        }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
          isActive
            ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
        }`}
      >
        <Icon className={`w-5 h-5 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
        {item.label}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-4">
        {/* Right: brand (شعار واسم الورشة) */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md">
            <Wrench className="w-5 h-5" />
          </div>
          <div className="overflow-hidden">
            <h1 className="font-bold text-lg leading-tight text-foreground">{shopSettings.shopName}</h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              النظام الاحترافي نشط
            </p>
          </div>
        </div>

        {/* Middle: nav links (desktop) + mobile menu button */}
        <nav className="hidden lg:flex items-center gap-1 flex-1 justify-center overflow-x-auto">
          {navItems.map(renderNavItem)}
        </nav>
        <button
          onClick={() => setMobileMenuOpen((o) => !o)}
          className="lg:hidden flex items-center gap-2 px-3 py-2 rounded-xl bg-muted text-foreground hover:bg-muted/80 transition-all shrink-0"
          aria-label="القائمة"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>

        {/* Left: actions (theme toggle, split view, logout) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleTheme}
            title={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
            className="w-9 h-9 rounded-xl bg-muted text-foreground hover:bg-muted/80 flex items-center justify-center transition-all"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            onClick={onToggleSplit}
            title="Split View"
            aria-label="Split View"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
              splitView
                ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                : 'bg-muted text-foreground hover:bg-muted/80'
            }`}
          >
            <Columns2 className="w-4 h-4" />
            <span>وضع تقسيم الشاشة</span>
          </button>
          <button
            onClick={onLogout}
            title="تسجيل الخروج"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">تسجيل الخروج</span>
          </button>
        </div>
      </div>

      {/* Split ratio controls (only when split view is active) */}
      {splitView && (
        <div className="border-t border-border bg-muted/30 px-4 py-2 flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">وضع التقسيم:</span>
          <button
            onClick={() => onSetSplitRatio('50-50')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
              splitRatio === '50-50'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-foreground border border-border'
            }`}
          >
            50/50
          </button>
          <button
            onClick={() => onSetSplitRatio('60-40')}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
              splitRatio === '60-40'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-foreground border border-border'
            }`}
          >
            60/40
          </button>
          <button
            onClick={onCloseSplit}
            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 transition-all"
          >
            إغلاق اللوحة
          </button>
        </div>
      )}

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-card p-4 space-y-1.5">
          {navItems.map(renderNavItem)}
        </div>
      )}
    </header>
  );
}
