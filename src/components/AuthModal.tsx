import React, { useState } from 'react';
import { X, Wrench, Lock, User, Mail, Shield, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { COUNTRIES } from '@/lib/countries';

interface AuthModalProps {
  isOpen: boolean;
  mode: 'login' | 'register';
  onClose: () => void;
  onLoginSuccess: (user: { name: string; email: string; shopName: string; countryId?: string }) => void;
}

export default function AuthModal({ isOpen, mode: initialMode, onClose, onLoginSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [managerName, setManagerName] = useState('');
  const [shopName, setShopName] = useState('مركز الإتقان لصيانة الهواتف');
  const [countryId, setCountryId] = useState('SA');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    if (mode === 'register') {
      if (!managerName || !shopName) {
        toast.error('يرجى إدخال اسم الورشة والمدير');
        return;
      }
      const userData = { name: managerName, email, shopName, countryId };
      localStorage.setItem('mobile_repair_auth_v2', JSON.stringify(userData));
      toast.success('تم إنشاء الحساب وتسجيل الدخول بنجاح!');
      onLoginSuccess(userData);
    } else {
      // Login
      const userData = { name: managerName || 'مدير الورشة', email, shopName };
      localStorage.setItem('mobile_repair_auth_v2', JSON.stringify(userData));
      toast.success('مرحباً بك مجدداً في لوحة الإدارة');
      onLoginSuccess(userData);
    }
    onClose();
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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
              {mode === 'login' ? 'تسجيل الدخول إلى لوحة التحكم' : 'إنشاء الحساب وبدء العمل'}
            </button>
          </div>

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
      </div>
    </div>
  );
}
