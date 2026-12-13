import React, { useRef, useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { Wrench, Smartphone, Zap, BarChart3, MessageSquare, ArrowLeft, ChevronLeft, ChevronRight, CheckCircle2, Check, Lock, UserPlus, Eye, Camera, Printer, Barcode, TrendingUp, Package, MessageCircle, RotateCcw, ClipboardList, Wallet } from 'lucide-react';

export const ONBOARDING_SEEN_KEY = 'salesphone_onboarding_seen_v1';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenTracking: () => void;
  onGuestMode?: () => void;
}

/* ---------- Onboarding UI mockups (mini previews of the real app screens) ---------- */

function MockupDashboard({ currencySymbol }: { currencySymbol: string }) {
  return (
    <div className="rounded-3xl border border-border bg-card shadow-xl shadow-primary/5 p-4 sm:p-5 space-y-4 w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        </div>
        <span className="text-[11px] font-bold text-muted-foreground">لوحة التحكم</span>
      </div>
      <div>
        <p className="font-black text-foreground text-sm sm:text-base">مرحباً، ورشة النور لصيانة الهواتف</p>
        <p className="text-[11px] text-muted-foreground">إليك ملخص عملك اليوم</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-primary/10 border border-primary/20 p-3">
          <Wrench className="w-4 h-4 text-primary mb-1.5" />
          <p className="text-lg font-black font-mono text-foreground leading-none">12</p>
          <p className="text-[10px] font-bold text-muted-foreground mt-1">تذكرة اليوم</p>
        </div>
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-3">
          <TrendingUp className="w-4 h-4 text-emerald-600 mb-1.5" />
          <p className="text-base font-black font-mono text-foreground leading-none">8,450 <span className="text-[10px]">{currencySymbol}</span></p>
          <p className="text-[10px] font-bold text-muted-foreground mt-1">أرباح هذا الشهر</p>
        </div>
      </div>
      <div className="flex items-end gap-1.5 h-16 px-1" dir="ltr">
        {[35, 55, 42, 70, 60, 88, 100].map((h, i) => (
          <div key={i} className={`flex-1 rounded-t-lg ${i === 6 ? 'bg-emerald-500' : 'bg-primary/40'}`} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="flex items-center justify-between rounded-2xl bg-muted/50 border border-border px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground truncate">تذكرة #REP-1001 — iPhone 14 Pro</p>
          <p className="text-[10px] text-muted-foreground">أحمد العتيبي</p>
        </div>
        <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">جاهز للتسليم</span>
      </div>
    </div>
  );
}

function MockupIntake() {
  const checklist = [
    { label: 'الشاشة سليمة', done: true },
    { label: 'البطارية 85%', done: true },
    { label: 'الكاميرا والسماعة', done: false },
  ];
  return (
    <div className="rounded-3xl border border-border bg-card shadow-xl shadow-primary/5 p-4 sm:p-5 space-y-4 w-full">
      <div className="flex items-center justify-between">
        <p className="font-black text-foreground text-sm sm:text-base flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-primary" />
          تذكرة استلام جديدة
        </p>
        <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">REP-1002</span>
      </div>
      <div className="space-y-2.5 text-xs">
        <div className="rounded-xl border border-border bg-background px-3 py-2.5 flex items-center justify-between">
          <span className="font-bold text-foreground">iPhone 14 Pro — تيتانيوم</span>
          <span className="text-muted-foreground text-[10px]">الجهاز</span>
        </div>
        <div className="rounded-xl border border-border bg-background px-3 py-2.5 flex items-center justify-between">
          <span className="font-mono font-bold text-foreground tracking-widest">••••••</span>
          <span className="text-muted-foreground text-[10px]">رمز القفل</span>
        </div>
      </div>
      <div className="space-y-1.5">
        {checklist.map((c) => (
          <div key={c.label} className="flex items-center gap-2 text-xs">
            <span className={`w-5 h-5 rounded-md flex items-center justify-center border ${c.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'bg-background border-border text-muted-foreground'}`}>
              {c.done ? <Check className="w-3 h-3" /> : <span className="w-2 h-2 rounded-full bg-muted-foreground/40" />}
            </span>
            <span className={c.done ? 'font-bold text-foreground' : 'text-muted-foreground'}>{c.label}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/25 to-cyan-500/20 border border-border flex items-center justify-center">
            <Camera className="w-4 h-4 text-primary" />
          </div>
        ))}
        <span className="text-[10px] font-bold text-muted-foreground">صور حالة الجهاز عند الاستلام</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-[11px] font-bold">
          <Printer className="w-3.5 h-3.5" /> طباعة الإيصال
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted border border-border text-[11px] font-bold text-foreground">
          <Barcode className="w-3.5 h-3.5 text-primary" /> ملصق الباركود
        </span>
      </div>
    </div>
  );
}

function MockupTracking() {
  const steps = [
    { label: 'تم الاستلام والفحص', state: 'done' },
    { label: 'جاري الإصلاح الآن', state: 'current' },
    { label: 'جاهز للتسليم', state: 'upcoming' },
  ] as const;
  return (
    <div className="rounded-3xl border border-border bg-card shadow-xl shadow-primary/5 p-4 sm:p-5 space-y-4 w-full">
      <div className="flex items-center justify-between">
        <p className="font-black text-foreground text-sm sm:text-base flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-emerald-600" />
          تتبع حالة جهازك
        </p>
        <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">مباشر</span>
      </div>
      <div className="rounded-2xl bg-muted/50 border border-border px-3 py-2.5 flex items-center justify-between">
        <span className="text-xs font-bold text-foreground">تذكرة #REP-1001</span>
        <span className="text-[10px] text-muted-foreground">iPhone 14 Pro</span>
      </div>
      <div className="space-y-0 px-1">
        {steps.map((s, i) => (
          <div key={s.label} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${s.state === 'done' ? 'bg-emerald-500 border-emerald-500 text-white' : s.state === 'current' ? 'bg-primary/15 border-primary text-primary' : 'bg-background border-border text-muted-foreground'}`}>
                {s.state === 'done' ? <Check className="w-3 h-3" /> : <span className={`w-2 h-2 rounded-full ${s.state === 'current' ? 'bg-primary animate-pulse' : 'bg-muted-foreground/40'}`} />}
              </span>
              {i < steps.length - 1 && <span className={`w-0.5 h-5 my-0.5 ${s.state === 'done' ? 'bg-emerald-500' : 'bg-border'}`} />}
            </div>
            <p className={`text-xs pb-3 ${s.state === 'upcoming' ? 'text-muted-foreground' : 'font-bold text-foreground'}`}>{s.label}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl rounded-tr-sm bg-emerald-500 text-white px-3.5 py-2.5 flex items-center gap-2 shadow-md shadow-emerald-500/25">
        <MessageCircle className="w-4 h-4 shrink-0" />
        <p className="text-[11px] font-bold leading-relaxed">مرحباً! هاتفك أصبح جاهزاً للاستلام من ورشتنا</p>
      </div>
    </div>
  );
}

function MockupFinance({ currencySymbol }: { currencySymbol: string }) {
  const rows = [
    { icon: Wallet, label: 'أرباح هذا الشهر', value: `24,300 ${currencySymbol}`, color: 'text-emerald-600 bg-emerald-500/10' },
    { icon: TrendingUp, label: 'عمولات الفنيين', value: `3,650 ${currencySymbol}`, color: 'text-primary bg-primary/10' },
    { icon: Package, label: 'تنبيه مخزون: شاشات iPhone', value: 'باقي 2 فقط', color: 'text-amber-600 bg-amber-500/10' },
  ];
  return (
    <div className="rounded-3xl border border-border bg-card shadow-xl shadow-primary/5 p-4 sm:p-5 space-y-4 w-full">
      <div className="flex items-center justify-between">
        <p className="font-black text-foreground text-sm sm:text-base flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-primary" />
          التقارير المالية
        </p>
        <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-muted border border-border text-muted-foreground">آخر 6 أشهر</span>
      </div>
      <div className="flex items-end gap-2 h-20 px-1" dir="ltr">
        {[40, 58, 48, 72, 66, 95].map((h, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
            <div className={`w-full rounded-t-lg ${i === 5 ? 'bg-emerald-500' : 'bg-primary/40'}`} style={{ height: `${h}%` }} />
            <span className="text-[8px] font-bold text-muted-foreground">{['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو'][i]}</span>
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center gap-2.5 rounded-2xl bg-muted/50 border border-border px-3 py-2.5">
            <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${r.color}`}>
              <r.icon className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-foreground flex-1 truncate">{r.label}</span>
            <span className="text-xs font-black font-mono text-foreground shrink-0">{r.value}</span>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-muted-foreground font-bold">حسابات الموردين والتجار محدثة لحظة بلحظة</p>
    </div>
  );
}

export default function LandingPage({ onOpenLogin, onOpenRegister, onOpenTracking, onGuestMode }: LandingPageProps) {
  const { currencySymbol } = useAppSettings();

  // Interactive onboarding: returning visitors who already saw the tour land
  // directly on the entry gate; everyone else starts with the slides.
  const [view, setView] = useState<'tour' | 'gate'>(() =>
    typeof window !== 'undefined' && localStorage.getItem(ONBOARDING_SEEN_KEY) === '1' ? 'gate' : 'tour'
  );
  const [slide, setSlide] = useState(0);
  const [animDir, setAnimDir] = useState<'next' | 'prev'>('next');
  const touchStartX = useRef<number | null>(null);

  const markTourSeen = () => {
    try {
      localStorage.setItem(ONBOARDING_SEEN_KEY, '1');
    } catch {
      // storage unavailable - ignore
    }
  };

  const openGate = () => {
    markTourSeen();
    setView('gate');
  };

  const goToSlide = (next: number) => {
    const clamped = Math.max(0, Math.min(3, next));
    setAnimDir(clamped >= slide ? 'next' : 'prev');
    setSlide(clamped);
  };

  const handleNext = () => {
    if (slide < 3) goToSlide(slide + 1);
    else openGate();
  };

  const handlePrev = () => {
    if (slide > 0) goToSlide(slide - 1);
  };

  // Skip jumps straight to the last slide (then "ابدأ الآن" opens the gate).
  const handleSkip = () => {
    markTourSeen();
    setAnimDir('next');
    setSlide(3);
  };

  const replayTour = () => {
    setAnimDir('next');
    setSlide(0);
    setView('tour');
  };

  // Touch swipe on mobile: swipe left = next, swipe right = previous (RTL).
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (dx < -50) handleNext();
    else if (dx > 50) handlePrev();
  };

  const slides = [
    {
      icon: Wrench,
      badge: 'منصة سيلز فون',
      title: 'أهلاً بك في منصة سيلز فون لإدارة ورش الصيانة',
      desc: 'نظام سحابي متكامل لإدارة التذاكر، العملاء، والأرباح من جوالك أو كمبيوترك في أي مكان.',
      bullets: ['تذاكر وعملاء ومخزون في مكان واحد', 'يعمل على الجوال والكمبيوتر بنفس التجربة', 'بيانات ورشتك محفوظة بأمان في السحابة'],
      mockup: <MockupDashboard currencySymbol={currencySymbol} />,
    },
    {
      icon: ClipboardList,
      badge: 'استلام وفحص',
      title: 'استلام سريع وفحص دقيق بالصور',
      desc: 'سجل بيانات الهاتف، رسم/رمز القفل، قائمة فحص الاستلام، وصور حالة الجهاز مع طباعة إيصال وملصق باركود بضغطة زر.',
      bullets: ['قائمة فحص استلام موثقة بالكامل', 'صور حالة الجهاز تحميك من أي نزاع', 'إيصال وملصق باركود بضغطة زر واحدة'],
      mockup: <MockupIntake />,
    },
    {
      icon: MessageCircle,
      badge: 'تتبع وواتساب',
      title: 'تتبع مباشر للعميل وإشعارات واتساب تلقائية',
      desc: 'أرسل رابط تتبع خاص لعميلك ليتابع حالة جهازه لحظة بلحظة، وأبلغه بجاهزية هاتفه عبر واتساب فوراً.',
      bullets: ['رابط تتبع خاص لكل تذكرة وعميل', 'تحديثات حالة فورية لحظة بلحظة', 'إشعار جاهزية الجهاز عبر واتساب'],
      mockup: <MockupTracking />,
    },
    {
      icon: BarChart3,
      badge: 'تقارير ومخزون',
      title: 'تقارير مالية دقيقة وإدارة المخزون والموردين',
      desc: 'راقب أرباحك الشهرية، عمولات الفنيين، نواقص قطع الغيار، وحسابات التجار بكل سهولة.',
      bullets: ['أرباح ومصروفات شهرية واضحة', 'عمولات الفنيين تُحسب تلقائياً', 'تنبيهات نواقص المخزون وحسابات الموردين'],
      mockup: <MockupFinance currencySymbol={currencySymbol} />,
    },
  ];
  const current = slides[slide];
  const isLast = slide === slides.length - 1;
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans" dir="rtl">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25">
              <Wrench className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-black text-xl tracking-tight text-foreground">سيلز فون <span className="text-primary font-light text-sm">للصيانة</span></h1>
              <p className="text-xs text-muted-foreground font-medium">نظام إدارة ورش صيانة الهواتف المحمولة</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-primary transition-colors">مميزات النظام</a>
            <a href="#about" className="hover:text-primary transition-colors">عن النظام</a>
            <a href="#contact" className="hover:text-primary transition-colors">اتصل بنا</a>
          </div>

          {view === 'tour' ? (
            <button
              type="button"
              onClick={handleSkip}
              title="تخطي الجولة التعريفية والانتقال للشريحة الأخيرة"
              className="flex items-center gap-1.5 bg-muted text-foreground border border-border px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-muted/70 transition-all active:scale-95"
            >
              تخطي
              <ArrowLeft className="w-4 h-4 text-primary" />
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={onOpenTracking}
                className="hidden sm:flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-secondary/80 transition-all shadow-xs"
              >
                <Smartphone className="w-4 h-4 text-primary" />
                تتبع حالة جهازك
              </button>
              <button
                onClick={onOpenLogin}
                className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-primary/20 transition-all"
              >
                <Lock className="w-4 h-4" />
                تسجيل الدخول
              </button>
              <button
                onClick={onOpenRegister}
                className="hidden sm:flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-bold text-sm shadow-md shadow-primary/20 hover:opacity-90 transition-all"
              >
                <UserPlus className="w-4 h-4" />
                إنشاء حساب جديد
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Interactive onboarding tour / entry gate */}
      <section className="relative overflow-hidden py-10 sm:py-14 lg:py-20 bg-gradient-to-b from-primary/5 via-background to-background">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {view === 'tour' ? (
            <div
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="bg-card rounded-[2rem] border border-border shadow-2xl overflow-hidden"
            >
              <div className="h-1.5 bg-muted">
                <div className="h-full bg-gradient-to-l from-primary to-cyan-500 transition-all duration-500" style={{ width: `${((slide + 1) / slides.length) * 100}%` }} />
              </div>
              <div
                key={`${slide}-${animDir}`}
                className={`p-5 sm:p-8 lg:p-10 grid md:grid-cols-2 gap-8 items-center animate-in fade-in duration-300 ${animDir === 'next' ? 'slide-in-from-left-6' : 'slide-in-from-right-6'}`}
              >
                <div className="space-y-5 text-center md:text-right order-last md:order-first">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                    <current.icon className="w-3.5 h-3.5" />
                    {current.badge}
                    <span className="font-mono opacity-70" dir="ltr">{slide + 1} / {slides.length}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-foreground leading-[1.35]">{current.title}</h2>
                  <p className="text-base text-muted-foreground leading-relaxed">{current.desc}</p>
                  <ul className="space-y-2 text-right max-w-sm mx-auto md:mx-0">
                    {current.bullets.map((b) => (
                      <li key={b} className="flex items-center gap-2 text-sm font-bold text-foreground">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="order-first md:order-last flex justify-center w-full">
                  <div className="w-full max-w-md">{current.mockup}</div>
                </div>
              </div>
              <div className="border-t border-border px-4 sm:px-6 py-4 flex items-center justify-between gap-3 bg-muted/30">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={slide === 0}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-card border border-border text-foreground text-sm font-bold hover:bg-muted transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
                >
                  <ChevronRight className="w-4 h-4" />
                  السابق
                </button>
                <div className="flex items-center gap-2">
                  {slides.map((s, i) => (
                    <button
                      key={s.title}
                      type="button"
                      aria-label={`الشريحة ${i + 1}: ${s.title}`}
                      aria-current={i === slide}
                      onClick={() => goToSlide(i)}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${i === slide ? 'w-8 bg-primary' : 'w-2.5 bg-muted-foreground/30 hover:bg-muted-foreground/50'}`}
                    />
                  ))}
                </div>
                {isLast ? (
                  <button
                    type="button"
                    onClick={openGate}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
                  >
                    ابدأ الآن
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold shadow-md shadow-primary/25 hover:opacity-95 transition-all active:scale-95"
                  >
                    التالي
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="max-w-md mx-auto bg-card rounded-[2rem] border border-border shadow-2xl p-6 sm:p-8 space-y-5 text-center animate-in fade-in zoom-in-95 duration-200">
              <div className="space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25 mx-auto">
                  <Wrench className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-foreground">أهلاً بك في سيلز فون</h2>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">نظام إدارة ورش صيانة الهواتف — اختر كيف تريد المتابعة الآن</p>
                </div>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98"
                >
                  <Lock className="w-4 h-4" />
                  تسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="w-full flex items-center justify-center gap-2 bg-card text-foreground border border-border px-6 py-3.5 rounded-2xl font-bold text-sm hover:bg-muted/50 transition-all active:scale-98"
                >
                  <UserPlus className="w-4 h-4 text-primary" />
                  إنشاء حساب جديد
                </button>
                {onGuestMode && (
                  <button
                    type="button"
                    onClick={onGuestMode}
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all active:scale-98"
                  >
                    <Eye className="w-4 h-4" />
                    تجربة النظام كزائر
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenTracking}
                  className="w-full flex items-center justify-center gap-2 bg-secondary text-secondary-foreground px-6 py-3.5 rounded-2xl font-bold text-sm hover:bg-secondary/80 transition-all active:scale-98"
                >
                  <Smartphone className="w-4 h-4 text-primary" />
                  تتبع حالة جهازك
                </button>
              </div>
              <div className="border-t border-border pt-4">
                <button
                  type="button"
                  onClick={replayTour}
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  عرض الجولة التعريفية
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-muted/30 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <h2 className="text-3xl font-black tracking-tight text-foreground">لماذا يختار أصحاب الورش نظام سيلز فون؟</h2>
            <p className="text-muted-foreground text-sm">كل ما تحتاجه لإدارة ورشتك باحترافية، سرعة، ودقة مالية عالية.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4 hover:shadow-lg transition-all">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                <Zap className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-lg">استلام وتذاكر سريعة</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">أرشفة الأجهزة، تسجيل فحص الاستلام، ونسب البطارية وIMEI في ثوانٍ معدودة.</p>
            </div>

            <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4 hover:shadow-lg transition-all">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <MessageSquare className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-lg">إشعارات واتساب ذكية</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">إرسال رسائل تأكيد الاستلام والتنبيه بأن الجهاز جاهز مع رابط تتبع مباشر بنقرة واحدة.</p>
            </div>

            <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4 hover:shadow-lg transition-all">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <Smartphone className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-lg">تتبع مباشر للعملاء</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">صفحة تتبع مستقلة ومؤمنة تتيح للعملاء متابعة مراحل إصلاح أجهزتهم بكل شفافية.</p>
            </div>

            <div className="bg-card rounded-3xl p-6 border border-border shadow-xs space-y-4 hover:shadow-lg transition-all">
              <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <BarChart3 className="w-7 h-7" />
              </div>
              <h3 className="font-bold text-lg">تقارير وأرباح دقيقة</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">حساب الدخل، تكاليف قطع الغيار، ومصروفات الورشة مع رسوم بيانية شهرية للأرباح.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-right">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm">سيلز فون للصيانة</h4>
              <p className="text-xs text-muted-foreground">جميع الحقوق محفوظة © {new Date().getFullYear()}</p>
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <a href="#" className="hover:text-primary">الشروط والأحكام</a>
            <a href="#" className="hover:text-primary">سياسة الخصوصية</a>
            <a href="#" className="hover:text-primary">الدعم الفني</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
