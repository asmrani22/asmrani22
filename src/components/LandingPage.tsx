import React from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { Wrench, Smartphone, ShieldCheck, Zap, BarChart3, MessageSquare, ArrowLeft, CheckCircle2, Phone, MapPin, Lock, UserPlus, Eye } from 'lucide-react';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenRegister: () => void;
  onOpenTracking: () => void;
  onGuestMode?: () => void;
}

export default function LandingPage({ onOpenLogin, onOpenRegister, onOpenTracking, onGuestMode }: LandingPageProps) {
  const { currencySymbol } = useAppSettings();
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

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenTracking}
              className="hidden sm:flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-secondary/80 transition-all shadow-xs"
            >
              <Smartphone className="w-4 h-4 text-primary" />
              تتبع جهازك
            </button>
            <button
              onClick={onOpenLogin}
              className="flex items-center gap-2 bg-primary/10 text-primary px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-primary/20 transition-all"
            >
              <Lock className="w-4 h-4" />
              دخول الإدارة
            </button>
            <button
              onClick={onOpenRegister}
              className="hidden sm:flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-bold text-sm shadow-md shadow-primary/20 hover:opacity-90 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              إنشاء ورشة
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden py-20 lg:py-32 bg-gradient-to-b from-primary/5 via-background to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-right">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
                <Zap className="w-3.5 h-3.5" />
                الإصدار الاحترافي المتكامل لإدارة مراكز الصيانة
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-foreground leading-[1.2]">
                أدر ورشة صيانة الهواتف بكفاءة <span className="text-primary underline decoration-primary/30 decoration-wavy">احترافية فائقة</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto lg:mx-0">
                نظام متكامل لإدارة تذاكر الصيانة، تتبع العملاء عبر الـ WhatsApp، إدارة المخزون وقطع الغيار، والتقارير المالية والأرباح بدقة متناهية.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
                <button
                  onClick={onOpenTracking}
                  className="w-full sm:w-auto flex items-center justify-center gap-3 bg-primary text-primary-foreground px-8 py-4 rounded-2xl font-bold text-base shadow-xl shadow-primary/30 hover:opacity-95 transition-all active:scale-95"
                >
                  <Smartphone className="w-5 h-5" />
                  تتبع حالة جهازك الآن
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={onOpenRegister}
                  className="w-full sm:w-auto flex items-center justify-center gap-3 bg-card text-foreground border border-border px-8 py-4 rounded-2xl font-bold text-base hover:bg-muted/50 transition-all shadow-sm"
                >
                  <UserPlus className="w-5 h-5 text-primary" />
                  ابدأ مجاناً لورشَتِك
                </button>
              </div>
              {onGuestMode && (
                <div className="flex flex-col items-center lg:items-start gap-2 pt-1">
                  <button
                    onClick={onGuestMode}
                    className="w-full sm:w-auto flex items-center justify-center gap-3 bg-emerald-600 text-white px-8 py-4 rounded-2xl font-bold text-base shadow-xl shadow-emerald-600/30 hover:bg-emerald-700 transition-all active:scale-95"
                  >
                    <Eye className="w-5 h-5" />
                    تجربة النظام كزائر (معاينة حية)
                  </button>
                  <p className="text-xs text-muted-foreground font-medium">
                    تصفح لوحة التحكم بكامل صفحاتها والبيانات التجريبية فوراً — دون إنشاء حساب.
                  </p>
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="bg-card rounded-3xl p-6 border border-border shadow-2xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-full h-2 bg-gradient-to-r from-primary to-cyan-500"></div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
                        ✓
                      </div>
                      <div>
                        <h4 className="font-bold text-sm">تذكرة صيانة #REP-1001</h4>
                        <p className="text-xs text-muted-foreground">iPhone 14 Pro - أحمد العتيبي</p>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">جاهز للتسليم</span>
                  </div>
                  <div className="bg-muted/40 p-4 rounded-2xl space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">التكلفة المتوقعة:</span>
                      <span className="font-bold font-mono">850 {currencySymbol}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">حالة الفحص:</span>
                      <span className="font-bold text-emerald-600">تم الإصلاح بنجاح</span>
                    </div>
                  </div>
                  <div className="pt-2">
                    <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                      <div className="bg-emerald-500 h-full w-full rounded-full"></div>
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground mt-1">
                      <span>استلام</span>
                      <span>فحص</span>
                      <span>إصلاح</span>
                      <span className="text-emerald-600 font-bold">جاهز</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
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
