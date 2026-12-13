'use client';

import React, { useEffect, useState } from 'react';
import { fetchPlatformCopyright } from '@/lib/db';
import { LANGUAGE_CHANGED_EVENT } from '@/lib/AppSettingsContext';
import {
  DEFAULT_COPYRIGHT_NAME,
  COPYRIGHT_UPDATED_EVENT,
  normalizeCopyrightLink,
} from '@/lib/platform';

type FooterLanguage = 'ar' | 'en';

function detectLanguageFromPage(): FooterLanguage {
  const htmlLang = document.documentElement.lang?.toLowerCase() || '';
  if (htmlLang.startsWith('en')) return 'en';
  if (htmlLang.startsWith('ar')) return 'ar';
  try {
    const saved = JSON.parse(localStorage.getItem('mobile_repair_settings_v2') || 'null') as { language?: string } | null;
    if (saved?.language === 'en') return 'en';
  } catch {
    // ignore storage errors
  }
  return 'ar';
}

export default function CopyrightFooter({ className = '' }: { className?: string }) {
  const [language, setLanguage] = useState<FooterLanguage>('ar');
  const [copyrightName, setCopyrightName] = useState(DEFAULT_COPYRIGHT_NAME);
  const [copyrightLink, setCopyrightLink] = useState('');

  useEffect(() => {
    setLanguage(detectLanguageFromPage());
    const handleLanguageChange = (event: Event) => {
      const detail = (event as CustomEvent<{ language?: string }>).detail;
      if (detail?.language === 'en' || detail?.language === 'ar') {
        setLanguage(detail.language);
      }
    };
    const observer = new MutationObserver(() => {
      setLanguage(detectLanguageFromPage());
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    window.addEventListener(LANGUAGE_CHANGED_EVENT, handleLanguageChange);
    return () => {
      observer.disconnect();
      window.removeEventListener(LANGUAGE_CHANGED_EVENT, handleLanguageChange);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const loadCopyright = () => {
      void fetchPlatformCopyright()
        .then((copyright) => {
          if (cancelled) return;
          setCopyrightName(copyright.name || DEFAULT_COPYRIGHT_NAME);
          setCopyrightLink(copyright.link);
        })
        .catch(() => undefined);
    };
    loadCopyright();
    window.addEventListener(COPYRIGHT_UPDATED_EVENT, loadCopyright);
    return () => {
      cancelled = true;
      window.removeEventListener(COPYRIGHT_UPDATED_EVENT, loadCopyright);
    };
  }, []);

  const isEn = language === 'en';

  const nameElement = copyrightLink ? (
    <a
      href={normalizeCopyrightLink(copyrightLink)}
      target="_blank"
      rel="noopener noreferrer"
      className="font-black text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
    >
      {copyrightName}
    </a>
  ) : (
    <span className="font-black text-foreground">{copyrightName}</span>
  );

  return (
    <footer
      dir={isEn ? 'ltr' : 'rtl'}
      className={`shrink-0 border-t border-border bg-card px-4 py-3.5 text-center shadow-[0_-4px_24px_rgba(0,0,0,0.05)] ${className}`}
    >
      <p className="text-xs font-bold leading-relaxed text-foreground/85 sm:text-sm">
        {isEn ? (
          <>
            All Rights Reserved © 2026 Workshop Manager — Designed &amp; Developed by{' '}
            {nameElement}
          </>
        ) : (
          <>
            جميع الحقوق محفوظة © 2026 منصة مدير الورشة (Workshop Manager) — تطوير وتصميم:{' '}
            {nameElement}
          </>
        )}
      </p>
    </footer>
  );
}
