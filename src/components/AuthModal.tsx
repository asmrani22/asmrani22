import React, { useState, useEffect } from 'react';
import { X, Wrench, Lock, User, Mail, Shield, UserPlus, Eye, CheckCircle2, AlertCircle, Phone, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { COUNTRIES } from '@/lib/countries';
import { AUTH_KEY } from '@/lib/platform';
import { supabase } from '@/lib/supabase';
import {
  clearPendingRegistration,
  createWorkshopForUser,
  resolveWorkshopForUser,
  savePendingRegistration,
} from '@/lib/db';

export interface PlatformUser {
  name: string;
  email: string;
  shopName: string;
  countryId?: string;
  role?: 'superadmin' | 'workshop' | 'guest';
  workshopId?: string;
  subscriptionEndsAt?: string | null;
}

interface AuthModalProps {
  isOpen: boolean;
  mode: 'login' | 'register';
  onClose: () => void;
  onLoginSuccess: (user: PlatformUser) => void;
  onGuestLogin?: () => void;
}

export default function AuthModal({ isOpen, mode: initialMode, onClose, onLoginSuccess, onGuestLogin }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [managerName, setManagerName] = useState('');
  const [shopName, setShopName] = useState('مركز الإتقان لصيانة الهواتف');
  const [countryId, setCountryId] = useState('SA');
  const [phone, setPhone] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingCreated, setPendingCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setPendingCreated(false);
      setNotice(null);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const finishLogin = (userData: PlatformUser) => {
    localStorage.setItem(AUTH_KEY, JSON.stringify(userData));
    toast.success('مرحباً بك مجدداً في لوحة الإدارة');
    onLoginSuccess(userData);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setNotice(null);
    if (!email || !password) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }
    const emailNorm = email.trim().toLowerCase();
    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (!managerName || !shopName) {
          toast.error('يرجى إدخال اسم الورشة والمدير');
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: emailNorm,
          password,
          options: { data: { owner_name: managerName, shop_name: shopName } },
        });
        if (error) {
          const msg = /already|registered|exists/i.test(error.message)
            ? 'هذا البريد الإلكتروني مسجل مسبقاً في المنصة. جرّب تسجيل الدخول.'
            : error.message;
          setNotice(msg);
          toast.error(msg);
          return;
        }
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          const msg = 'هذا البريد الإلكتروني مسجل مسبقاً في المنصة. جرّب تسجيل الدخول.';
          setNotice(msg);
          toast.error(msg);
          return;
        }
        const pending = { ownerName: managerName, shopName, email: emailNorm, phone, countryId };
        savePendingRegistration(data.user ? { ...pending, userId: data.user.id } : pending);
        // Immediately upsert the workshop row (status=pending, role=workshop)
        // so it shows up in the Super Admin panel right away — with or
        // without an active session (email-confirmation flows included).
        // The saved pending registration above is only a fallback that
        // completes the same upsert on first login if this attempt failed.
        let createdWorkshop = null as Awaited<ReturnType<typeof createWorkshopForUser>>;
        if (data.user) {
          createdWorkshop = await createWorkshopForUser({ ...pending, userId: data.user.id });
          if (createdWorkshop) clearPendingRegistration();
        }
        const created = createdWorkshop;
        // If we already have a session (email confirmation is off), enter the
        // smart waiting screen right away: the page resolves the pending
        // workshop and auto-polls its status every 10 seconds until activation.
        if (data.session && created) {
          const userData: PlatformUser = {
            name: created.ownerName,
            email: created.email,
            shopName: created.shopName,
            countryId: created.countryId,
            role: 'workshop',
            workshopId: created.id,
            subscriptionEndsAt: created.subscriptionEndsAt,
          };
          localStorage.setItem(AUTH_KEY, JSON.stringify(userData));
          onLoginSuccess(userData);
          onClose();
          toast.info('تم إنشاء حساب ورشتك بنجاح! حسابك بانتظار التفعيل من الإدارة');
          return;
        }
        if (data.session) {
          await supabase.auth.signOut();
        }
        setPendingCreated(true);
        return;
      }

      // Login via Supabase Auth, then load the workshop profile row.
      const { data, error } = await supabase.auth.signInWithPassword({ email: emailNorm, password });
      if (error || !data.user) {
        setNotice('بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.');
        return;
      }
      const profile = await resolveWorkshopForUser(data.user);
      if (!profile) {
        await supabase.auth.signOut();
        setNotice('لم يتم العثور على ملف ورشتك في قاعدة البيانات. تواصل مع إدارة المنصة أو أنشئ حساباً جديداً.');
        return;
      }
      if (profile.role === 'super_admin') {
        finishLogin({
          name: profile.ownerName,
          email: profile.email,
          shopName: profile.shopName || 'منصة سيلز فون',
          countryId: profile.countryId,
          role: 'superadmin',
          workshopId: profile.id,
          subscriptionEndsAt: profile.subscriptionEndsAt,
        });
        return;
      }
      if (profile.status === 'pending') {
        // Keep the session and enter the app: the page shows the smart waiting
        // screen, which auto-polls Supabase every 10 seconds and forwards the
        // workshop to its dashboard the moment the admin activates it.
        const userData: PlatformUser = {
          name: profile.ownerName,
          email: profile.email,
          shopName: profile.shopName,
          countryId: profile.countryId,
          role: 'workshop',
          workshopId: profile.id,
          subscriptionEndsAt: profile.subscriptionEndsAt,
        };
        localStorage.setItem(AUTH_KEY, JSON.stringify(userData));
        onLoginSuccess(userData);
        onClose();
        toast.info('حسابك قيد المراجعة والتفعيل من قبل الإدارة — تابع شاشة الانتظار، وسيتم تفعيلك تلقائياً');
        return;
      }
      if (profile.status === 'suspended') {
        await supabase.auth.signOut();
        setNotice('تم إيقاف حساب ورشتك من قبل إدارة المنصة. تواصل مع الإدارة لمعرفة التفاصيل.');
        return;
      }
      finishLogin({
        name: profile.ownerName,
        email: profile.email,
        shopName: profile.shopName,
        countryId: profile.countryId,
        role: 'workshop',
        workshopId: profile.id,
        subscriptionEndsAt: profile.subscriptionEndsAt,
      });
    } catch (err) {
      console.error(err);
      setNotice('تعذّر الاتصال بقاعدة البيانات. تحقق من اتصالك بالإنترنت وحاول مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-6 border-b border-border bg-muted/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-md">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-foreground">
                {mode === 'login' ? 'تسجيل الدخول للإدارة' : 'إنشاء حساب ورشة جديدة'}
              </h3>
              <p className="text-xs text-muted-foreground">نظام سيلز فون لإدارة مراكز الصيانة</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {pendingCreated ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>
            <h4 className="font-black text-lg text-foreground">تم استلام طلب إنشاء حسابك بنجاح ✅</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">
              تم استلام طلب إنشاء حسابك بنجاح، حسابك قيد المراجعة والتفعيل من قبل الإدارة.
              بعد تأكيد بريدك وتسجيل الدخول ستظهر لك شاشة انتظار ذكية تفحص حالة حسابك تلقائياً كل ١٠ ثوانٍ،
              وسيتم توجيهك فوراً إلى لوحة تحكم ورشتك بمجرد اعتماد الطلب.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all"
            >
              فهمت، شكراً
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {notice && (
            <div className="flex items-start gap-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 rounded-2xl p-3.5 text-xs font-semibold leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">اسم الورشة / المركز</label>
                <div className="relative">
                  <Wrench className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">اسم المدير / الفني المسؤول</label>
                <div className="relative">
                  <User className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    placeholder="مثال: محمد الأحمد"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">رقم هاتف الورشة (واتساب)</label>
                <div className="relative">
                  <Phone className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="tel"
                    placeholder="+966500000000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-4 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                    dir="ltr"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">الدولة</label>
                <select
                  value={countryId}
                  onChange={(e) => setCountryId(e.target.value)}
                  className="w-full px-3.5 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameAr} ({c.currencySymbolAr} • +{c.phoneCode})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground mt-1">
                  سيتم ضبط رمز العملة ومفتاح الاتصال الدولي للواتساب تلقائياً حسب الدولة المختارة.
                </p>
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">البريد الإلكتروني أو اسم المستخدم</label>
            <div className="relative">
              <Mail className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="email"
                required
                placeholder="admin@salesphone.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-4 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">كلمة المرور</label>
            <div className="relative">
              <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                dir="ltr"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all disabled:opacity-60 disabled:pointer-events-none flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting
                ? 'جارٍ الاتصال بقاعدة البيانات…'
                : mode === 'login'
                  ? 'تسجيل الدخول إلى لوحة التحكم'
                  : 'إرسال طلب إنشاء الحساب'}
            </button>
          </div>

          {onGuestLogin && (
            <div className="pt-1 space-y-2">
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="flex-1 border-t border-border" />
                <span className="font-bold">أو</span>
                <span className="flex-1 border-t border-border" />
              </div>
              <button
                type="button"
                onClick={() => { onClose(); onGuestLogin(); }}
                className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 transition-all active:scale-98"
              >
                <Eye className="w-5 h-5" />
                تجربة النظام كزائر (معاينة حية)
              </button>
              <p className="text-[11px] text-muted-foreground text-center">
                تصفح كل صفحات النظام بالبيانات التجريبية الجاهزة دون إنشاء حساب (وضع القراءة فقط).
              </p>
            </div>
          )}

          <div className="text-center pt-2">
            {mode === 'login' ? (
              <p className="text-xs text-muted-foreground">
                ليس لديك حساب ورشة؟{' '}
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className="text-primary font-bold hover:underline"
                >
                  إنشاء حساب جديد
                </button>
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                لديك حساب بالفعل؟{' '}
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-primary font-bold hover:underline"
                >
                  تسجيل الدخول
                </button>
              </p>
            )}
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
