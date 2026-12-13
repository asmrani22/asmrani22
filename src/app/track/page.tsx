'use client';

import React, { useState, useEffect } from 'react';
import TrackingTab, { PublicShopInfo } from '@/components/TrackingTab';
import { AppSettingsProvider } from '@/lib/AppSettingsContext';
import { ShopSettings } from '@/types/repair';
import { initialShopSettings } from '@/data/initialData';
import { searchPublicTickets } from '@/lib/db';
import { applyThemeVars, getThemePreset } from '@/lib/theme';
import { normalizePhoneForWhatsApp } from '@/lib/countries';
import { Wrench, Sun, Moon, Globe, MessageCircle } from 'lucide-react';
import { Toaster } from 'sonner';

/**
 * Public customer tracking page (/track).
 * - Fully public: no login required.
 * - Supports auto-search via URL: /track?track=REP-1001 (or ?code=REP-1001).
 * - Ticket data is fetched live from Supabase by ticket number
 *   (the ticket_tracking_view never exposes parts_cost or notes).
 * - Theme/language preferences stay in this browser's localStorage.
 */
export default function TrackPage() {
  const [shopSettings, setShopSettings] = useState<ShopSettings>(initialShopSettings);
  const [shopInfo, setShopInfo] = useState<PublicShopInfo>({});
  const [initialQuery, setInitialQuery] = useState('');

  useEffect(() => {
    try {
      const savedSettings = localStorage.getItem('mobile_repair_settings_v2');
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings) as ShopSettings;
        setShopSettings((prev) => ({
          ...prev,
          language: parsed.language,
          themePreset: parsed.themePreset,
          customBackground: parsed.customBackground,
          customAccent: parsed.customAccent,
        }));
      }
    } catch (e) {
      console.error(e);
    }

    const params = new URLSearchParams(window.location.search);
    const q = params.get('track') || params.get('code') || '';
    if (q) setInitialQuery(q);
  }, []);

  useEffect(() => {
    const lang = shopSettings.language === 'en' ? 'en' : 'ar';
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    applyThemeVars(shopSettings.themePreset, shopSettings.customBackground, shopSettings.customAccent);
  }, [shopSettings.language, shopSettings.themePreset, shopSettings.customBackground, shopSettings.customAccent]);

  const isEn = shopSettings.language === 'en';
  const isDark = getThemePreset(shopSettings.themePreset).dark;
  const displayShopName = shopInfo.shopName || shopSettings.shopName;
  const displayShopPhone = shopInfo.shopPhone || shopSettings.shopPhone;
  const displayShopAddress = shopInfo.shopAddress || shopSettings.shopAddress;
  const shopWhatsApp = displayShopPhone
    ? normalizePhoneForWhatsApp(displayShopPhone, shopInfo.countryId || shopSettings.countryId)
    : '';

  const persistSettings = (next: ShopSettings) => {
    setShopSettings(next);
    try {
      localStorage.setItem('mobile_repair_settings_v2', JSON.stringify(next));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
      <div
        className="min-h-screen bg-background text-foreground font-sans flex flex-col"
        dir={isEn ? 'ltr' : 'rtl'}
        lang={isEn ? 'en' : 'ar'}
      >
        <Toaster position="top-center" richColors />

        {/* Customer-only header: shop identity (non-clickable) + theme/language toggles only */}
        <header className="sticky top-0 z-40 bg-card/90 backdrop-blur border-b border-border shadow-xs">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg leading-tight truncate text-foreground">
                {displayShopName}
              </h1>
              <p className="text-[11px] text-muted-foreground">{isEn ? 'Repair status tracking' : 'نظام تتبع حالة الصيانة'}</p>
            </div>
            <div className="ms-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => persistSettings({ ...shopSettings, themePreset: isDark ? 'tech-blue' : 'charcoal' })}
                title={isEn ? 'Toggle dark/light mode' : 'تبديل الوضع الليلي/النهاري'}
                className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => persistSettings({ ...shopSettings, language: isEn ? 'ar' : 'en' })}
                title={isEn ? 'Switch to Arabic' : 'Switch to English'}
                className="h-9 px-3 rounded-xl bg-muted border border-border flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-all"
              >
                <Globe className="w-4 h-4" />
                {isEn ? 'عربي' : 'EN'}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-4xl mx-auto w-full">
          <TrackingTab
            tickets={[]}
            shopSettings={shopSettings}
            initialQuery={initialQuery}
            onSearchTicket={async (q) => searchPublicTickets(q)}
            onFoundShopInfo={setShopInfo}
          />
        </main>

        <footer className="p-5 text-center border-t border-border space-y-3">
          <div className="text-[11px] text-muted-foreground space-y-1">
            {displayShopAddress ? <p>{displayShopAddress}</p> : null}
            {displayShopPhone ? (
              <p dir="ltr" className="font-mono">{displayShopPhone}</p>
            ) : null}
          </div>
          {shopWhatsApp ? (
            <a
              href={`https://wa.me/${shopWhatsApp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-2xl font-bold text-sm transition-all shadow-md shadow-emerald-600/25 active:scale-95"
            >
              <MessageCircle className="w-4 h-4" />
              {isEn ? 'Contact the shop on WhatsApp' : 'تواصل واتساب مع الورشة'}
            </a>
          ) : null}
        </footer>
      </div>
    </AppSettingsProvider>
  );
}
