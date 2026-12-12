'use client';

import React, { useEffect, useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { getCountry } from '@/lib/countries';
import {
  fetchWeather,
  geocodeCity,
  getBrowserPosition,
  getWeatherLabel,
  WeatherInfo,
} from '@/lib/weather';
import {
  Calendar,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Cloudy,
  Droplets,
  Loader2,
  MapPin,
  Moon,
  RefreshCw,
  Sun,
  Wind,
  Wrench,
} from 'lucide-react';

interface WeatherGreetingBannerProps {
  onOpenAddModal?: () => void;
}

type WeatherState =
  | { status: 'loading' }
  | { status: 'ready'; info: WeatherInfo; placeLabel: string }
  | { status: 'error' };

function WeatherIcon({ code, isDay, className = 'w-7 h-7' }: { code: number; isDay: boolean; className?: string }) {
  if (code === 0) {
    return isDay
      ? <Sun className={`${className} text-amber-500`} />
      : <Moon className={`${className} text-indigo-400`} />;
  }
  if (code === 1 || code === 2) {
    return isDay
      ? <CloudSun className={`${className} text-amber-500`} />
      : <CloudMoon className={`${className} text-indigo-400`} />;
  }
  if (code === 3) return <Cloudy className={`${className} text-slate-400`} />;
  if (code === 45 || code === 48) return <CloudFog className={`${className} text-slate-400`} />;
  if ([51, 53, 55, 56, 57].includes(code)) return <CloudDrizzle className={`${className} text-sky-500`} />;
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return <CloudRain className={`${className} text-sky-600`} />;
  if ([71, 73, 75, 77, 85, 86].includes(code)) return <CloudSnow className={`${className} text-sky-300`} />;
  if ([95, 96, 99].includes(code)) return <CloudLightning className={`${className} text-amber-500`} />;
  return <Cloud className={`${className} text-slate-400`} />;
}

export default function WeatherGreetingBanner({ onOpenAddModal }: WeatherGreetingBannerProps) {
  const { settings, language, t } = useAppSettings();
  const isEn = language === 'en';
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState<WeatherState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  // Keep the greeting/date current across time boundaries.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Auto-refresh weather every 15 minutes.
  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), 15 * 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  const countryId = settings.countryId;
  const weatherCity = settings.weatherCity || '';

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const { signal } = controller;

    const load = async () => {
      setWeather({ status: 'loading' });
      const country = getCountry(countryId);
      const capitalLabel = isEn ? country.capitalEn : country.capitalAr;
      const manualCity = weatherCity.trim();

      const tryLoad = async (lat: number, lon: number, label: string): Promise<boolean> => {
        try {
          const info = await fetchWeather(lat, lon, signal);
          if (!cancelled) setWeather({ status: 'ready', info, placeLabel: label });
          return true;
        } catch {
          return false;
        }
      };

      // 1) Manual city from settings (precise workshop city).
      if (manualCity) {
        try {
          const place = await geocodeCity(manualCity, language, signal);
          if (place && (await tryLoad(place.latitude, place.longitude, place.label))) return;
        } catch {
          // fall through to the capital fallback
        }
      } else {
        // 2) Automatic browser geolocation.
        try {
          const pos = await getBrowserPosition();
          if (await tryLoad(pos.latitude, pos.longitude, t('dashboard.yourLocation'))) return;
        } catch {
          // permission denied / unavailable -> capital fallback below
        }
      }

      // 3) Fallback: capital of the selected country (always works).
      if (await tryLoad(country.latitude, country.longitude, capitalLabel)) return;
      if (!cancelled) setWeather({ status: 'error' });
    };

    load();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countryId, weatherCity, language, reloadKey]);

  const hour = now.getHours();
  const name = settings.shopName?.trim() || (isEn ? 'our workshop' : 'ورشتنا');
  let greeting: string;
  if (hour >= 5 && hour < 12) {
    greeting = isEn ? `Good morning, ${name} ☀️` : `صباح الخير، ${name} ☀️`;
  } else if (hour >= 12 && hour < 17) {
    greeting = isEn ? `Have a nice day, ${name} 🌤️` : `طاب يومك، ${name} 🌤️`;
  } else {
    greeting = isEn ? `Good evening, ${name} 🌙` : `مساء الخير، ${name} 🌙`;
  }

  const dateStr = new Intl.DateTimeFormat(isEn ? 'en-GB' : 'ar-EG-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  return (
    <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-card rounded-3xl p-5 sm:p-6 border border-border/60 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      {/* Smart greeting + Arabic date */}
      <div className="min-w-0 space-y-2">
        <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground leading-snug">
          {greeting}
        </h2>
        <p className="inline-flex items-center gap-1.5 text-muted-foreground text-sm font-semibold">
          <Calendar className="w-4 h-4 text-primary shrink-0" />
          {dateStr}
        </p>
        <p className="text-muted-foreground text-sm font-medium">
          {t('dashboard.welcomeSub')}
        </p>
      </div>

      {/* Live weather + quick action */}
      <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
        {weather.status === 'loading' && (
          <div className="flex items-center gap-3 bg-card/80 backdrop-blur border border-border rounded-2xl px-4 py-3.5 shadow-xs min-w-[230px]">
            <Loader2 className="w-6 h-6 animate-spin text-primary shrink-0" />
            <span className="text-sm font-bold text-muted-foreground">{t('dashboard.weatherLoading')}</span>
          </div>
        )}

        {weather.status === 'error' && (
          <div className="flex items-center gap-3 bg-card/80 backdrop-blur border border-border rounded-2xl px-4 py-3.5 shadow-xs min-w-[230px]">
            <Cloud className="w-7 h-7 text-muted-foreground shrink-0" />
            <span className="text-sm font-bold text-muted-foreground">{t('dashboard.weatherUnavailable')}</span>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title={isEn ? 'Retry' : 'إعادة المحاولة'}
              className="ms-auto p-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-all"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        )}

        {weather.status === 'ready' && (
          <div className="relative flex items-center gap-3 bg-card/80 backdrop-blur border border-border rounded-2xl px-4 py-3 shadow-xs min-w-[230px]">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <WeatherIcon code={weather.info.weatherCode} isDay={weather.info.isDay} />
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-foreground font-mono leading-none">
                  {Math.round(weather.info.temperature)}°
                </span>
                <span className="text-xs font-bold text-muted-foreground">C</span>
                <span className="text-sm font-bold text-foreground truncate">
                  {getWeatherLabel(weather.info.weatherCode, weather.info.isDay, language)}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-1 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{weather.placeLabel}</span>
              </p>
              {(weather.info.humidity !== null || weather.info.windSpeed !== null) && (
                <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-semibold mt-0.5">
                  {weather.info.humidity !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-sky-500" />
                      <span dir="ltr" className="font-mono">{Math.round(weather.info.humidity)}%</span>
                    </span>
                  )}
                  {weather.info.windSpeed !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Wind className="w-3 h-3 text-slate-400" />
                      <span dir="ltr" className="font-mono">{Math.round(weather.info.windSpeed)} km/h</span>
                    </span>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title={isEn ? 'Refresh weather' : 'تحديث الطقس'}
              className="absolute -top-2 -end-2 p-1.5 rounded-full bg-muted border border-border text-muted-foreground hover:text-foreground shadow-xs transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {onOpenAddModal && (
          <button
            onClick={onOpenAddModal}
            className="bg-primary text-primary-foreground px-5 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all flex items-center justify-center gap-2 active:scale-98 whitespace-nowrap"
          >
            <Wrench className="w-4 h-4" />
            {t('dashboard.newDevice')}
          </button>
        )}
      </div>
    </div>
  );
}
