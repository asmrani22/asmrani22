import React, { useState } from 'react';
import { ShopSettings } from '@/types/repair';
import { Settings, Save, Database, ShieldCheck, CheckCircle, Globe, Palette, Languages, MapPin, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { COUNTRIES } from '@/lib/countries';
import { THEME_PRESETS } from '@/lib/theme';
import { useAppSettings } from '@/lib/AppSettingsContext';

interface SettingsTabProps {
  shopSettings: ShopSettings;
  onUpdateSettings: (newSettings: ShopSettings) => void;
  /** Workshop owners only: changes the password of their own workshop account. */
  onChangePassword?: (currentPassword: string, newPassword: string) => { ok: boolean; error?: string } | Promise<{ ok: boolean; error?: string }>;
}

export default function SettingsTab({ shopSettings, onUpdateSettings, onChangePassword }: SettingsTabProps) {
  const [formData, setFormData] = useState<ShopSettings>(shopSettings);
  const [saved, setSaved] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { t, language } = useAppSettings();

  const handleChangePassword = async () => {
    if (!onChangePassword) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error(language === 'en' ? 'Please fill in all password fields' : 'يرجى ملء جميع حقول تغيير كلمة المرور');
      return;
    }
    if (newPassword.length < 6) {
      toast.error(language === 'en' ? 'New password must be at least 6 characters' : 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(language === 'en' ? 'Password confirmation does not match' : 'تأكيد كلمة المرور الجديدة غير مطابق لها');
      return;
    }
    const result = await onChangePassword(currentPassword, newPassword);
    if (!result.ok) {
      toast.error(result.error || (language === 'en' ? 'Could not change password' : 'تعذّر تغيير كلمة المرور'));
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    toast.success(language === 'en' ? 'Workshop password changed successfully' : 'تم تغيير كلمة مرور الورشة بنجاح');
  };

  const patchSettings = (patch: Partial<ShopSettings>) => {
    const next = { ...formData, ...patch };
    setFormData(next);
    onUpdateSettings(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const inputClass = 'w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm text-foreground';

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">{t('settings.title')}</h2>
        <p className="text-muted-foreground text-sm">
          {t('settings.subtitle')}
        </p>
      </div>

      {saved && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-4 flex items-center gap-3 text-emerald-800 dark:text-emerald-300 animate-in fade-in">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">{t('common.saved')}</p>
        </div>
      )}

      {/* Shop Info Settings Form */}
      <form onSubmit={handleSubmit} className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-5">
        <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          {t('settings.shopInfo')}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{t('settings.shopName')}</label>
            <input
              type="text"
              required
              value={formData.shopName}
              onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{t('settings.shopPhone')}</label>
            <input
              type="text"
              required
              value={formData.shopPhone}
              onChange={(e) => setFormData({ ...formData, shopPhone: e.target.value })}
              className={inputClass}
              dir="ltr"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-muted-foreground mb-1">{t('settings.shopAddress')}</label>
            <input
              type="text"
              required
              value={formData.shopAddress}
              onChange={(e) => setFormData({ ...formData, shopAddress: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">{t('settings.taxNumber')}</label>
            <input
              type="text"
              value={formData.taxNumber || ''}
              onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              {t('settings.country')}
            </label>
            <select
              value={formData.countryId || 'SA'}
              onChange={(e) => patchSettings({ countryId: e.target.value })}
              className={inputClass}
            >
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === 'en' ? c.nameEn : c.nameAr} ({language === 'en' ? c.currencySymbolEn : c.currencySymbolAr} • +{c.phoneCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              {t('settings.weatherCity')}
            </label>
            <input
              type="text"
              value={formData.weatherCity || ''}
              onChange={(e) => setFormData({ ...formData, weatherCity: e.target.value })}
              placeholder={language === 'en' ? 'e.g. Jeddah, Alexandria' : 'مثال: جدة، الإسكندرية، أم درمان'}
              className={inputClass}
            />
            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{t('settings.weatherCityHint')}</p>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-muted-foreground mb-1">{t('settings.receiptNote')}</label>
            <textarea
              rows={3}
              value={formData.receiptNote}
              onChange={(e) => setFormData({ ...formData, receiptNote: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">{t('settings.countryHint')}</p>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition-all shadow-sm"
          >
            <Save className="w-4 h-4" />
            {t('common.save')}
          </button>
        </div>
      </form>

      {/* Workshop account password (workshop owners only) */}
      {onChangePassword && (
        <div className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-5">
          <div>
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
              <Lock className="w-5 h-5 text-primary" />
              {t('settings.security')}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">{t('settings.changePasswordHint')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {([
              { label: t('settings.currentPassword'), value: currentPassword, setter: setCurrentPassword, show: showCurrent, setShow: setShowCurrent },
              { label: t('settings.newPassword'), value: newPassword, setter: setNewPassword, show: showNew, setShow: setShowNew },
              { label: t('settings.confirmPassword'), value: confirmPassword, setter: setConfirmPassword, show: showConfirm, setShow: setShowConfirm },
            ]).map((field) => (
              <div key={field.label}>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">{field.label}</label>
                <div className="relative">
                  <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type={field.show ? 'text' : 'password'}
                    value={field.value}
                    onChange={(e) => field.setter(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    autoComplete="off"
                    className="w-full pl-11 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono text-left"
                  />
                  <button
                    type="button"
                    onClick={() => field.setShow(!field.show)}
                    title={field.show ? (language === 'en' ? 'Hide password' : 'إخفاء كلمة المرور') : (language === 'en' ? 'Show password' : 'إظهار كلمة المرور')}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted-foreground hover:text-foreground transition-all"
                  >
                    {field.show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleChangePassword}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-xl font-bold text-sm hover:opacity-90 transition-all shadow-sm"
            >
              <Lock className="w-4 h-4" />
              {t('settings.changePassword')}
            </button>
          </div>
        </div>
      )}

      {/* Appearance: Language + Theme */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-6">
        <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
          <Palette className="w-5 h-5 text-primary" />
          {t('settings.appearance')}
        </h3>

        {/* Language toggle */}
        <div>
          <label className="block text-xs font-bold text-muted-foreground mb-2 flex items-center gap-1.5">
            <Languages className="w-4 h-4" />
            {t('common.language')}
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => patchSettings({ language: 'ar' })}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                language === 'ar'
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'bg-muted text-foreground hover:bg-muted/80'
              }`}
            >
              العربية (AR)
            </button>
            <button
              type="button"
              onClick={() => patchSettings({ language: 'en' })}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all ${
                language === 'en'
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'bg-muted text-foreground hover:bg-muted/80'
              }`}
            >
              English (EN)
            </button>
          </div>
        </div>

        {/* Theme presets */}
        <div>
          <label className="block text-xs font-bold text-muted-foreground mb-2">{t('settings.themePreset')}</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {THEME_PRESETS.map((preset) => {
              const isActive = (formData.themePreset || 'tech-blue') === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => patchSettings({ themePreset: preset.id })}
                  className={`flex items-center gap-2.5 p-3 rounded-2xl border text-start transition-all ${
                    isActive
                      ? 'border-primary ring-2 ring-primary/30 bg-primary/5'
                      : 'border-border hover:border-primary/50 bg-background'
                  }`}
                >
                  <span
                    className="w-7 h-7 rounded-lg border border-border shrink-0"
                    style={{ backgroundColor: preset.vars['--background'], position: 'relative', overflow: 'hidden' }}
                  >
                    <span
                      className="absolute inset-x-0 bottom-0 h-2.5"
                      style={{ backgroundColor: preset.vars['--primary'] }}
                    ></span>
                  </span>
                  <span className="text-xs font-bold text-foreground leading-tight">
                    {language === 'en' ? preset.nameEn : preset.nameAr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom colors */}
        <div>
          <label className="block text-xs font-bold text-muted-foreground mb-2">{t('settings.customColors')}</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-3 bg-background border border-border rounded-2xl px-3.5 py-2.5 cursor-pointer">
              <input
                type="color"
                value={formData.customBackground || '#f7f9fc'}
                onChange={(e) => patchSettings({ customBackground: e.target.value })}
                className="w-9 h-9 rounded-lg overflow-hidden cursor-pointer bg-transparent border-0 p-0"
                dir="ltr"
              />
              <span className="text-sm font-medium text-foreground">{t('settings.bgColor')}</span>
            </label>
            <label className="flex items-center gap-3 bg-background border border-border rounded-2xl px-3.5 py-2.5 cursor-pointer">
              <input
                type="color"
                value={formData.customAccent || '#3b5bdb'}
                onChange={(e) => patchSettings({ customAccent: e.target.value })}
                className="w-9 h-9 rounded-lg overflow-hidden cursor-pointer bg-transparent border-0 p-0"
                dir="ltr"
              />
              <span className="text-sm font-medium text-foreground">{t('settings.accentColor')}</span>
            </label>
          </div>
          {(formData.customBackground || formData.customAccent) && (
            <button
              type="button"
              onClick={() => patchSettings({ customBackground: undefined, customAccent: undefined })}
              className="mt-2 text-xs font-bold text-rose-600 hover:underline"
            >
              {t('settings.resetCustom')}
            </button>
          )}
        </div>
      </div>

      {/* Supabase Readiness Card */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              {language === 'en' ? 'Supabase Integration Readiness' : 'جاهزية الربط مع Supabase'}
            </h3>
            <p className="text-xs text-muted-foreground">
              {language === 'en'
                ? 'Current storage works locally (LocalStorage) with full support for future integration'
                : 'التخزين الحالي يعمل محلياً (LocalStorage) مع دعم كامل للربط المستقبلي'}
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {language === 'en'
            ? 'The data structure (TypeScript Interfaces & state functions) is fully designed to connect to a Supabase database via the '
            : 'تم تصميم بنية البيانات في هذا النظام (TypeScript Interfaces وتوابع الحالة) لتكون جاهزة تماماً للربط بقاعدة بيانات Supabase عبر عميل '}
          <code className="bg-muted px-1.5 py-0.5 rounded text-xs">@supabase/supabase-js</code>
          {language === 'en' ? ' and creating the following tables:' : ' وإنشاء الجداول التالية:'}
        </p>
        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1 bg-muted/40 p-4 rounded-xl">
          <li><strong className="text-foreground">repair_tickets</strong>: {language === 'en' ? 'to store repair tickets, customers, and statuses.' : 'لتخزين بيانات تذاكر الصيانة والعملاء والحالات.'}</li>
          <li><strong className="text-foreground">inventory_items</strong>: {language === 'en' ? 'to manage spare parts, prices, and quantities.' : 'لإدارة قطع الغيار والأسعار والكميات.'}</li>
          <li><strong className="text-foreground">workshop_expenses</strong>: {language === 'en' ? 'to record operating expenses.' : 'لتسجيل المصروفات التشغيلية.'}</li>
          <li><strong className="text-foreground">shop_settings</strong>: {language === 'en' ? 'workshop and branch settings.' : 'إعدادات الورشة والفرع.'}</li>
        </ul>
      </div>
    </div>
  );
}
