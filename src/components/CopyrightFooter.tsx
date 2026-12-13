'use client';

import React, { useEffect, useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { fetchPlatformCopyright } from '@/lib/db';
import {
  DEFAULT_COPYRIGHT_NAME,
  COPYRIGHT_UPDATED_EVENT,
  normalizeCopyrightLink,
} from '@/lib/platform';

export default function CopyrightFooter({ className = '' }: { className?: string }) {
  const { language } = useAppSettings();
  const isEn = language === 'en';
  const [copyrightName, setCopyrightName] = useState(DEFAULT_COPYRIGHT_NAME);
  const [copyrightLink, setCopyrightLink] = useState('');

  useEffect(() => {
    let cancelled = false;
    const loadCopyright = () => {
      void fetchPlatformCopyright()
        .then((copyright) => {
          if (cancelled) return;
          setCopyrightName(copyright.name);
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

  const nameElement = copyrightLink ? (
    <a
      href={normalizeCopyrightLink(copyrightLink)}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-foreground/80 underline-offset-4 transition-colors hover:text-primary hover:underline"
    >
      {copyrightName}
    </a>
  ) : (
    <span className="font-semibold text-foreground/80">{copyrightName}</span>
  );

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className={`px-4 py-3 text-center text-[11px] leading-relaxed text-muted-foreground sm:text-xs ${className}`}
    >
      <p>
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
    </div>
  );
}
