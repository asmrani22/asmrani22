'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Hourglass, Loader2, LogOut, MessageCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { WorkshopStatus } from '@/lib/platform';
import CopyrightFooter from '@/components/CopyrightFooter';

interface PendingApprovalScreenProps {
  shopName: string;
  ownerName?: string;
  /** Platform support WhatsApp (digits) from the `platform_settings` table. */
  supportPhone: string;
  /** Re-fetches the workshop status from Supabase; returns the fresh status (null on failure). */
  onCheckStatus: () => Promise<WorkshopStatus | null>;
  onLogout: () => void;
}

/**
 * Smart waiting screen for newly registered workshops whose account is still
 * `pending`. It auto-polls Supabase every 10 seconds (plus a manual refresh
 * button); the moment the admin activates the workshop, the parent page
 * updates the profile and this screen unmounts into the workshop dashboard.
 */
export default function PendingApprovalScreen({ shopName, ownerName, supportPhone, onCheckStatus, onLogout }: PendingApprovalScreenProps) {
  const [checking, setChecking] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);
  const checkingRef = useRef(false);
  const onCheckStatusRef = useRef(onCheckStatus);
  onCheckStatusRef.current = onCheckStatus;

  const runCheck = async (manual: boolean) => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    setChecking(true);
    try {
      const status = await onCheckStatusRef.current();
      setLastCheckedAt(new Date());
      if (status === 'active') {
        toast.success('تم تفعيل حساب ورشتك بنجاح! جاري توجيهك إلى لوحة التحكم…');
      } else if (manual && status === 'pending') {
        toast.info('حسابك ما زال قيد المراجعة والتفعيل من قبل الإدارة');
      } else if (manual && !status) {
        toast.error('تعذّر فحص حالة الحساب حالياً، تحقق من اتصالك بالإنترنت وحاول مجدداً');
      }
    } catch {
      if (manual) toast.error('تعذّر فحص حالة الحساب حالياً، تحقق من اتصالك بالإنترنت وحاول مجدداً');
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  };

  // Auto-polling: re-check the account status in Supabase every 10 seconds.
  useEffect(() => {
    const timer = setInterval(() => {
      void runCheck(false);
    }, 10000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const supportDigits = (supportPhone || '').replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    `مرحباً إدارة منصة مدير الورشة، أرغب في تسريع تفعيل حساب ورشتي (${shopName}) المسجل بانتظار المراجعة.`
  );

  const steps = [
    { title: 'إنشاء الحساب', desc: 'تم استلام طلب إنشاء حساب ورشتك بنجاح', state: 'done' as const },
    { title: 'مراجعة وتفعيل الإدارة', desc: 'حسابك الآن بانتظار التفعيل من إدارة المنصة', state: 'current' as const },
    { title: 'دخول لوحة تحكم الورشة', desc: 'سيتم توجيهك تلقائياً فور اكتمال التفعيل', state: 'upcoming' as const },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-b from-primary/5 via-background to-background text-foreground flex items-center justify-center p-4">
      <div className="bg-card w-full max-w-lg rounded-3xl border border-border shadow-2xl p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="relative w-20 h-20 mx-auto">
            <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 flex items-center justify-center">
              <Hourglass className="w-9 h-9 text-amber-600 dark:text-amber-400 animate-pulse" />
            </div>
            <div className="absolute -bottom-1 -left-1 w-7 h-7 rounded-full bg-card border border-border flex items-center justify-center shadow-sm">
              <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
            </div>
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-black text-foreground">حسابك بانتظار التفعيل</h2>
            <p className="text-sm font-bold text-foreground">{shopName}</p>
            {ownerName && <p className="text-xs text-muted-foreground font-semibold">مرحباً {ownerName}</p>}
            <p className="text-sm text-muted-foreground leading-relaxed">
              شكراً لتسجيلك في منصة مدير الورشة. حساب ورشتك حالياً <span className="font-bold text-amber-600 dark:text-amber-400">قيد المراجعة والتفعيل من قبل الإدارة</span>،
              وسيتم إتاحة الدخول إلى لوحة تحكم ورشتك فور اعتماد الطلب.
            </p>
          </div>
        </div>

        {/* Progress steps */}
        <div className="bg-muted/40 rounded-2xl border border-border p-4 space-y-0">
          {steps.map((step, idx) => (
            <div key={step.title} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                    step.state === 'done'
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : step.state === 'current'
                        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-400'
                        : 'bg-background border-border text-muted-foreground'
                  }`}
                >
                  {step.state === 'done' ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : step.state === 'current' ? (
                    <Hourglass className="w-4 h-4 animate-pulse" />
                  ) : (
                    <span className="text-xs font-black font-mono">{idx + 1}</span>
                  )}
                </div>
                {idx < steps.length - 1 && (
                  <div className={`w-0.5 flex-1 my-1 min-h-5 ${step.state === 'done' ? 'bg-emerald-500' : 'bg-border'}`} />
                )}
              </div>
              <div className="pb-4 min-w-0">
                <p className={`text-sm font-bold ${step.state === 'upcoming' ? 'text-muted-foreground' : 'text-foreground'}`}>{step.title}</p>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Live status */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <span className="px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 text-xs font-bold">
            حالة الحساب: قيد المراجعة والتفعيل
          </span>
          <p className="text-[11px] text-muted-foreground font-medium">
            يتم فحص حالة حسابك تلقائياً كل ١٠ ثوانٍ
            {lastCheckedAt
              ? ` — آخر فحص: ${new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(lastCheckedAt)}`
              : ''}
          </p>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            بمجرد تفعيل الإدارة لحسابك سيتم توجيهك تلقائياً إلى لوحة تحكم ورشتك فوراً دون الحاجة لإعادة تسجيل الدخول.
          </p>
        </div>

        {/* Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => void runCheck(true)}
            disabled={checking}
            className="w-full flex items-center justify-center gap-2 bg-primary hover:opacity-95 text-primary-foreground px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 transition-all active:scale-98 disabled:opacity-60 disabled:pointer-events-none"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            {checking ? 'جارٍ فحص حالة الحساب…' : 'تحديث الحالة الآن'}
          </button>
          {supportDigits && (
            <a
              href={`https://wa.me/${supportDigits}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all active:scale-98"
            >
              <MessageCircle className="w-4 h-4" />
              تواصل مع الإدارة لتسريع التفعيل
            </a>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-muted text-foreground font-bold text-sm hover:bg-muted/70 transition-all"
          >
            <LogOut className="w-4 h-4" />
            تسجيل الخروج
          </button>
        </div>

        <CopyrightFooter className="border-t border-border px-0 pt-4" />
      </div>
    </div>
  );
}
