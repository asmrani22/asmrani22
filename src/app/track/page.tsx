'use client';

import React, { useState, useEffect } from 'react';
import TrackingTab from '@/components/TrackingTab';
import { AppSettingsProvider } from '@/lib/AppSettingsContext';
import { RepairItem, ShopSettings } from '@/types/repair';
import { initialTickets, initialShopSettings } from '@/data/initialData';
import { applyThemeVars } from '@/lib/theme';
import { Wrench } from 'lucide-react';
import { Toaster } from 'sonner';

/**
 * Public customer tracking page (/track).
 * - Fully public: no login required.
 * - Supports auto-search via URL: /track?track=REP-1001 (or ?code=REP-1001).
 * - Reads shared localStorage data (tickets + shop settings) from the same origin.
 */
export default function TrackPage() {
  const [tickets, setTickets] = useState<RepairItem[]>(initialTickets);
  const [shopSettings, setShopSettings] = useState<ShopSettings>(initialShopSettings);
  const [initialQuery, setInitialQuery] = useState('');

  useEffect(() => {
    try {
      const savedTickets = localStorage.getItem('mobile_repair_tickets_v2');
      if (savedTickets) setTickets(JSON.parse(savedTickets) as RepairItem[]);
      const savedSettings = localStorage.getItem('mobile_repair_settings_v2');
      if (savedSettings) setShopSettings(JSON.parse(savedSettings) as ShopSettings);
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

  return (
    <AppSettingsProvider settings={shopSettings} onUpdateSettings={setShopSettings}>
      <div
        className="min-h-screen bg-background text-foreground font-sans flex flex-col"
        dir={isEn ? 'ltr' : 'rtl'}
        lang={isEn ? 'en' : 'ar'}
      >
        <Toaster position="top-center" richColors />

        {/* Public shop header */}
        <header className="sticky top-0 z-40 bg-card/90 backdrop-blur border-b border-border shadow-xs">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-base sm:text-lg leading-tight truncate text-foreground">
                {shopSettings.shopName}
              </h1>
              <p className="text-[11px] text-muted-foreground">{isEn ? 'Repair status tracking' : 'نظام تتبع حالة الصيانة'}</p>
            </div>
            <a
              href="/"
              className="ms-auto text-xs font-bold text-primary hover:underline shrink-0"
            >
              {isEn ? 'Home' : 'الرئيسية'}
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-4xl mx-auto w-full">
          <TrackingTab tickets={tickets} shopSettings={shopSettings} initialQuery={initialQuery} />
        </main>

        <footer className="p-4 text-center text-[11px] text-muted-foreground border-t border-border">
          {shopSettings.shopAddress}
          {shopSettings.shopPhone ? (
            <>
              {' · '}
              <span dir="ltr" className="font-mono">{shopSettings.shopPhone}</span>
            </>
          ) : null}
        </footer>
      </div>
    </AppSettingsProvider>
  );
}
