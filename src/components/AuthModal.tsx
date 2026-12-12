import React, { useState, useEffect } from 'react';
import { X, Wrench, Lock, User, Mail, Shield, UserPlus, Eye, CheckCircle2, AlertCircle, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { COUNTRIES } from '@/lib/countries';
import {
  AUTH_KEY,
  ensureLegacyWorkshop,
  findWorkshopByEmail,
  loadSuperAdminProfile,
  registerWorkshop,
} from '@/lib/platform';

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!email || !password) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }
    const emailNorm = email.trim().toLowerCase();

    if (mode === 'register') {
      if (!managerName || !shopName) {
        toast.error('يرجى إدخال اسم الورشة والمدير');
        return;
      }
      const result = registerWorkshop({ ownerName: managerName, shopName, email: emailNorm, password, phone, countryId });
      if (!result.ok) {
        setNotice(result.error || 'تعذّر إنشاء الحساب');
        toast.error(result.error || 'تعذّر إنشاء الحساب');
        return;
      }
      setPendingCreated(true);
      return;
    }

    // Login: super admin first (always uses the stored, possibly updated, profile).
    const superAdmin = loadSuperAdminProfile();
    if (emailNorm === superAdmin.email) {
      if (password === superAdmin.password) {
        finishLogin({ name: superAdmin.name, email: superAdmin.email, shopName: 'منصة سيلز فون', role: 'superadmin' });
      } else {
        setNotice('بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.');
      }
      return;
    }

    const account = findWorkshopByEmail(emailNorm);
    if (account) {
      if (account.password && account.password !== password) {
        setNotice('بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني وكلمة المرور.');
        return;
      }
      if (account.status === 'pending') {
        setNotice('حسابك قيد المراجعة والتفعيل من قبل الإدارة. سيتم إتاحة الدخول فور اعتماد الطلب.');
        return;
      }
      if (account.status === 'suspended') {
        setNotice('تم إيقاف حساب ورشتك من قبل إدارة المنصة. تواصل مع الإدارة لمعرفة التفاصيل.');
        return;
      }
      finishLogin({
        name: account.ownerName,
        email: account.email,
        shopName: account.shopName,
        countryId: account.countryId,
        role: 'workshop',
        workshopId: account.id,
        subscriptionEndsAt: account.subscriptionEndsAt,
      });
      return;
    }

    // Legacy fallback: a session saved before multi-tenancy existed.
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      const legacy = saved ? JSON.parse(saved) : null;
      if (legacy && typeof legacy.email === 'string' && legacy.email.trim().toLowerCase() === emailNorm) {
        const acc = ensureLegacyWorkshop(legacy);
        if (acc.status === 'active') {
          finishLogin({
            name: acc.ownerName,
            email: acc.email,
            shopName: acc.shopName,
            countryId: acc.countryId,
            role: 'workshop',
            workshopId: acc.id,
            subscriptionEndsAt: acc.subscriptionEndsAt,
          });
          return;
        }
      }
    } catch {
      // ignore legacy parse errors
    }

    setNotice('لا يوجد حساب مسجل بهذا البريد الإلكتروني. أنشئ حساب ورشة جديد أولاً.');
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
              سيتم إتاحة الدخول إلى لوحة تحكم ورشتك فور اعتماد الطلب وتحديد مدة الاشتراك.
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
              className="w-full py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all"
            >
              {mode === 'login' ? 'تسجيل الدخول إلى لوحة التحكم' : 'إرسال طلب إنشاء الحساب'}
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
