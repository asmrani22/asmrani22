'use client';

import React, { createContext, useContext, useEffect } from 'react';
import { ShopSettings } from '@/types/repair';
import { CountryInfo, getCountry } from '@/lib/countries';
import { AppLanguage, translate } from '@/lib/i18n';
import { initialShopSettings } from '@/data/initialData';

interface AppSettingsContextValue {
  settings: ShopSettings;
  updateSettings: (s: ShopSettings) => void;
  country: CountryInfo;
  currencySymbol: string;
  language: AppLanguage;
  t: (key: string) => string;
  setLanguage: (lang: AppLanguage) => void;
  setCountry: (countryId: string) => void;
}

const defaultValue: AppSettingsContextValue = {
  settings: initialShopSettings,
  updateSettings: () => {},
  country: getCountry(initialShopSettings.countryId),
  currencySymbol: getCountry(initialShopSettings.countryId).currencySymbolAr,
  language: 'ar',
  t: (key: string) => translate('ar', key),
  setLanguage: () => {},
  setCountry: () => {},
};

export const LANGUAGE_CHANGED_EVENT = 'workshop-manager-language-change';

const AppSettingsContext = createContext<AppSettingsContextValue>(defaultValue);

interface AppSettingsProviderProps {
  settings: ShopSettings;
  onUpdateSettings: (s: ShopSettings) => void;
  children: React.ReactNode;
}

export function AppSettingsProvider({ settings, onUpdateSettings, children }: AppSettingsProviderProps) {
  const language: AppLanguage = settings.language === 'en' ? 'en' : 'ar';

  useEffect(() => {
    try {
      window.dispatchEvent(
        new CustomEvent(LANGUAGE_CHANGED_EVENT, { detail: { language } })
      );
    } catch {
      // not in a browser window - ignore
    }
  }, [language]);
  const country = getCountry(settings.countryId);
  const currencySymbol = language === 'en' ? country.currencySymbolEn : country.currencySymbolAr;

  const value: AppSettingsContextValue = {
    settings,
    updateSettings: onUpdateSettings,
    country,
    currencySymbol,
    language,
    t: (key: string) => translate(language, key),
    setLanguage: (lang: AppLanguage) => onUpdateSettings({ ...settings, language: lang }),
    setCountry: (countryId: string) => onUpdateSettings({ ...settings, countryId }),
  };

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings(): AppSettingsContextValue {
  return useContext(AppSettingsContext);
}
