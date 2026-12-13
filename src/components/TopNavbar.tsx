import React, { useState } from 'react';
import {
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
  Palette,
  Languages,
  ShieldCheck,
  MessagesSquare,
} from 'lucide-react';
import { ShopSettings } from '@/types/repair';
import BrandLogo from '@/components/BrandLogo';
import NotificationBell from '@/components/NotificationBell';
import { GlobalNotificationItem } from '@/lib/useGlobalNotifications';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { THEME_PRESETS, getThemePreset } from '@/lib/theme';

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
  isSuperAdmin?: boolean;
  communityBadgeCount?: number;
  notifications?: GlobalNotificationItem[];
  notificationsUnreadCount?: number;
  notificationPermission?: NotificationPermission | 'unsupported';
  notificationsEnabled?: boolean;
  onSelectNotification?: (item: GlobalNotificationItem) => void;
  onEnableNotifications?: () => Promise<NotificationPermission | 'unsupported'>;
  onMarkAllNotificationsRead?: () => void;
  onOpenNotifications?: () => void;
}

const navItems = [
  { id: 'dashboard', icon: LayoutDashboard },
  { id: 'tickets', icon: Ticket },
  { id: 'inventory', icon: Package },
  { id: 'suppliers', icon: Users },
  { id: 'technicians', icon: UserCheck },
  { id: 'reports', icon: BarChart3 },
  { id: 'community', icon: MessagesSquare },
  { id: 'tracking', icon: Search },
  { id: 'settings', icon: Settings },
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
  isSuperAdmin = false,
  communityBadgeCount = 0,
  notifications = [],
  notificationsUnreadCount = 0,
  notificationPermission = 'default',
  notificationsEnabled = false,
  onSelectNotification,
  onEnableNotifications,
  onMarkAllNotificationsRead,
  onOpenNotifications,
}: TopNavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const { settings, updateSettings, language, setLanguage, t } = useAppSettings();

  const visibleNavItems = isSuperAdmin
    ? [...navItems, { id: 'superadmin', icon: ShieldCheck }]
    : navItems;

  const currentPreset = getThemePreset(settings.themePreset);
  const isDark = currentPreset.dark;

  const toggleTheme = () => {
    updateSettings({ ...settings, themePreset: isDark ? 'tech-blue' : 'charcoal' });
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
        className={`w-full flex items-center gap-3 whitespace-nowrap px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
          isActive
            ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
        }`}
      >
        <Icon className={`w-5 h-5 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
        {t(`nav.${item.id}`)}
        {item.id === 'community' && communityBadgeCount > 0 && (
          <span className="ms-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black leading-none text-white shadow-sm shadow-rose-600/40">
            {communityBadgeCount > 99 ? '99+' : communityBadgeCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 flex items-center gap-2 sm:gap-4">
        {/* Right: brand (شعار واسم الورشة) */}
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/logo-mark.png"
            alt="مدير الورشة — Workshop Manager"
            className="w-10 h-10 rounded-xl bg-black object-cover shadow-md shrink-0"
          />
          <div className="min-w-0 overflow-hidden">
            <h1 className="font-bold text-base sm:text-lg leading-tight text-foreground truncate max-w-[110px] sm:max-w-[200px]">{shopSettings.shopName}</h1>
            <p className="text-[11px] text-muted-foreground hidden sm:flex items-center gap-1 leading-tight">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <span className="font-bold">مدير الورشة</span>
              <span aria-hidden>•</span>
              <span dir="ltr" className="italic font-light tracking-wide">Workshop Manager</span>
            </p>
          </div>
        </div>

        {/* Middle: nav links (desktop) + mobile menu button */}
        <nav className="hidden lg:flex items-center gap-1 flex-1 justify-center overflow-x-auto">
          {visibleNavItems.map(renderNavItem)}
        </nav>
        <button
          onClick={() => setMobileMenuOpen((o) => !o)}
          className="lg:hidden flex items-center gap-2 px-3 py-2 rounded-xl bg-muted text-foreground hover:bg-muted/80 transition-all shrink-0"
          aria-label="Menu"
        >
          {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>

        {/* Left: actions (notifications, theme, colors, language, split view, logout) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <NotificationBell
            notifications={notifications}
            unreadCount={notificationsUnreadCount}
            permission={notificationPermission}
            alertsEnabled={notificationsEnabled}
            onSelect={(item) => onSelectNotification?.(item)}
            onEnableAlerts={async () => (onEnableNotifications ? await onEnableNotifications() : 'unsupported')}
            onMarkAllRead={() => onMarkAllNotificationsRead?.()}
            onOpen={onOpenNotifications}
          />

          <button
            onClick={toggleTheme}
            title={isDark ? t('topbar.themeLight') : t('topbar.themeDark')}
            className="w-9 h-9 rounded-xl bg-muted text-foreground hover:bg-muted/80 hidden sm:flex items-center justify-center transition-all"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Theme & colors shortcut */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => setThemeMenuOpen((o) => !o)}
              title={t('topbar.theme')}
              className="w-9 h-9 rounded-xl bg-muted text-foreground hover:bg-muted/80 flex items-center justify-center transition-all"
            >
              <Palette className="w-4 h-4" />
            </button>
            {themeMenuOpen && (
              <div className="absolute end-0 top-full mt-2 w-72 bg-card border border-border rounded-2xl shadow-xl p-4 z-50 space-y-3">
                <p className="text-xs font-bold text-muted-foreground">{t('settings.themePreset')}</p>
                <div className="grid grid-cols-3 gap-2">
                  {THEME_PRESETS.map((preset) => {
                    const isActive = currentPreset.id === preset.id;
                    return (
                      <button
                        key={preset.id}
                        onClick={() => updateSettings({ ...settings, themePreset: preset.id })}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                          isActive ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/50'
                        }`}
                        title={language === 'en' ? preset.nameEn : preset.nameAr}
                      >
                        <span
                          className="w-full h-7 rounded-md border border-border"
                          style={{ backgroundColor: preset.vars['--background'], position: 'relative', overflow: 'hidden' }}
                        >
                          <span className="absolute inset-x-0 bottom-0 h-2" style={{ backgroundColor: preset.vars['--primary'] }}></span>
                        </span>
                        <span className="text-[10px] font-bold text-foreground leading-tight text-center">
                          {language === 'en' ? preset.nameEn : preset.nameAr}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <label className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground cursor-pointer">
                    <input
                      type="color"
                      value={settings.customBackground || '#f7f9fc'}
                      onChange={(e) => updateSettings({ ...settings, customBackground: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                      dir="ltr"
                    />
                    {t('settings.bgColor')}
                  </label>
                  <label className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground cursor-pointer">
                    <input
                      type="color"
                      value={settings.customAccent || '#3b5bdb'}
                      onChange={(e) => updateSettings({ ...settings, customAccent: e.target.value })}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
                      dir="ltr"
                    />
                    {t('settings.accentColor')}
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Language toggle (عربي / EN) */}
          <button
            onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
            title={language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold bg-muted text-foreground hover:bg-muted/80 transition-all"
          >
            <Languages className="w-4 h-4" />
            {language === 'ar' ? 'EN' : 'عربي'}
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
            <span className="hidden sm:inline">{t('topbar.splitView')}</span>
          </button>
          <button
            onClick={onLogout}
            title={t('topbar.logout')}
            aria-label={t('topbar.logout')}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
          >
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>

      {/* Split ratio controls (only when split view is active) */}
      {splitView && (
        <div className="border-t border-border bg-muted/30 px-4 py-2 flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">{t('topbar.splitMode')}</span>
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
            {t('topbar.closePane')}
          </button>
        </div>
      )}

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-card p-4 space-y-1.5">
          {visibleNavItems.map(renderNavItem)}
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onLogout();
            }}
            className="flex w-full items-center gap-3 whitespace-nowrap px-4 py-3 rounded-2xl text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {t('topbar.logout')}
          </button>
        </div>
      )}
    </header>
  );
}
