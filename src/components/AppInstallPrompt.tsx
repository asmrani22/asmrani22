'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Download, Share, SquarePlus, ChevronRight } from 'lucide-react';
import { LANGUAGE_CHANGED_EVENT } from '@/lib/AppSettingsContext';

const INSTALL_DISMISSED_KEY = 'workshop_manager_install_dismissed_v1';

type PromptLanguage = 'ar' | 'en';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const PROMPT_TEXTS: Record<
  PromptLanguage,
  {
    title: string;
    description: string;
    installNow: string;
    later: string;
    iosTitle: string;
    iosText: string;
    shareLabel: string;
    addToHomeLabel: string;
  }
> = {
  ar: {
    title: 'مدير الورشة - Workshop Manager',
    description:
      'ثبّت التطبيق على جهازك للوصول السريع إلى لوحة تحكم ورشتك مباشرة من الشاشة الرئيسية.',
    installNow: 'تثبيت التطبيق الآن',
    later: 'لاحقاً',
    iosTitle: 'تثبيت التطبيق على آيفون',
    iosText:
      "لتثبيت التطبيق على آيفون: اضغط على أيقونة المشاركة (Share) بالأسفل ثم اختر 'إضافة إلى الصفحة الرئيسية' (Add to Home Screen)",
    shareLabel: 'مشاركة',
    addToHomeLabel: 'إضافة إلى الصفحة الرئيسية',
  },
  en: {
    title: 'مدير الورشة - Workshop Manager',
    description:
      'Install the app on your device for quick access to your workshop dashboard right from your home screen.',
    installNow: 'Install App Now',
    later: 'Later',
    iosTitle: 'Install the App on iPhone',
    iosText:
      "To install the app on iPhone: tap the Share icon below, then choose 'Add to Home Screen'.",
    shareLabel: 'Share',
    addToHomeLabel: 'Add to Home Screen',
  },
};

function detectLanguage(): PromptLanguage {
  try {
    const raw = localStorage.getItem('mobile_repair_settings_v2');
    if (raw) {
      const parsed = JSON.parse(raw) as { language?: unknown };
      if (parsed.language === 'en') return 'en';
      if (parsed.language === 'ar') return 'ar';
    }
  } catch {
    // ignore storage errors
  }
  return document.documentElement.lang === 'en' ? 'en' : 'ar';
}

function isDismissedThisSession(): boolean {
  try {
    return sessionStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function markDismissedThisSession(): void {
  try {
    sessionStorage.setItem(INSTALL_DISMISSED_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

function isStandaloneMode(): boolean {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true;
  } catch {
    // ignore matchMedia errors
  }
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true;
}

function isIOSDevice(): boolean {
  const ua = navigator.userAgent || '';
  return (
    /iphone|ipad|ipod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export default function AppInstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [language, setLanguage] = useState<PromptLanguage>('ar');
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setLanguage(detectLanguage());
    const onLanguageEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ language?: string }>).detail;
      if (detail?.language === 'en' || detail?.language === 'ar') {
        setLanguage(detail.language);
      } else {
        setLanguage(detectLanguage());
      }
    };
    window.addEventListener(LANGUAGE_CHANGED_EVENT, onLanguageEvent);
    window.addEventListener('storage', onLanguageEvent);
    return () => {
      window.removeEventListener(LANGUAGE_CHANGED_EVENT, onLanguageEvent);
      window.removeEventListener('storage', onLanguageEvent);
    };
  }, []);

  useEffect(() => {
    setIsIOS(isIOSDevice());
    if (isDismissedThisSession()) return;
    if (isStandaloneMode()) return;

    let cancelled = false;
    const mountedAt = Date.now();

    const tryShow = () => {
      if (cancelled) return;
      if (isDismissedThisSession()) return;
      if (isStandaloneMode()) return;
      if (deferredPromptRef.current || isIOSDevice()) {
        setVisible(true);
      }
    };

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      deferredPromptRef.current = event as BeforeInstallPromptEvent;
      setCanInstall(true);
      if (Date.now() - mountedAt >= 3000) tryShow();
    };

    const onAppInstalled = () => {
      markDismissedThisSession();
      deferredPromptRef.current = null;
      setCanInstall(false);
      setVisible(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    const timer = window.setTimeout(tryShow, 3000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleLater = () => {
    markDismissedThisSession();
    setVisible(false);
  };

  const handleInstallNow = async () => {
    const deferredPrompt = deferredPromptRef.current;
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
    } catch {
      // ignore prompt errors - the native dialog was already handled by the browser
    }
    deferredPromptRef.current = null;
    setCanInstall(false);
    markDismissedThisSession();
    setVisible(false);
  };

  if (!visible) return null;

  const text = PROMPT_TEXTS[language];
  const isEn = language === 'en';
  const showIOSInstructions = isIOS && !canInstall;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      lang={isEn ? 'en' : 'ar'}
      role="dialog"
      aria-modal="true"
      aria-label={text.title}
      className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center"
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={handleLater} />
      <div className="animate-in fade-in zoom-in-95 slide-in-from-bottom-4 relative w-full max-w-sm rounded-3xl border border-border bg-card p-6 text-center shadow-2xl duration-300">
        <button
          type="button"
          onClick={handleLater}
          aria-label={text.later}
          className="absolute top-3 end-3 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground transition-all hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <img
          src="/workshop-manager-icon-192.png"
          alt={text.title}
          className="mx-auto h-20 w-20 rounded-3xl border border-border object-cover shadow-lg shadow-primary/20"
        />
        <h3 className="mt-4 text-lg font-black text-foreground">{text.title}</h3>

        {showIOSInstructions ? (
          <>
            <div className="mt-4 space-y-3 rounded-2xl border border-primary/15 bg-primary/5 p-4">
              <div className="flex items-center justify-center text-primary">
                <Share className="h-8 w-8 animate-bounce" />
              </div>
              <p className="text-sm font-black text-foreground">{text.iosTitle}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{text.iosText}</p>
              <div className="flex items-center justify-center gap-2 pt-1 text-muted-foreground">
                <span className="flex flex-col items-center gap-1 text-[10px] font-bold">
                  <Share className="h-5 w-5 text-primary" />
                  {text.shareLabel}
                </span>
                <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
                <span className="flex flex-col items-center gap-1 text-[10px] font-bold">
                  <SquarePlus className="h-5 w-5 text-primary" />
                  {text.addToHomeLabel}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLater}
              className="mt-4 w-full rounded-2xl bg-muted px-6 py-3 text-sm font-bold text-foreground transition-all hover:bg-muted/70 active:scale-[0.99]"
            >
              {text.later}
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {text.description}
            </p>
            <button
              type="button"
              onClick={() => void handleInstallNow()}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:opacity-95 active:scale-[0.99]"
            >
              <Download className="h-5 w-5" />
              {text.installNow}
            </button>
            <button
              type="button"
              onClick={handleLater}
              className="mt-2.5 w-full rounded-2xl bg-muted px-6 py-3 text-sm font-bold text-foreground transition-all hover:bg-muted/70 active:scale-[0.99]"
            >
              {text.later}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
