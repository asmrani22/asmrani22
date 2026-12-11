import React, { useState } from 'react';
import { ShopSettings } from '@/types/repair';
import { Settings, Save, Database, ShieldCheck, CheckCircle } from 'lucide-react';

interface SettingsTabProps {
  shopSettings: ShopSettings;
  onUpdateSettings: (newSettings: ShopSettings) => void;
}

export default function SettingsTab({ shopSettings, onUpdateSettings }: SettingsTabProps) {
  const [formData, setFormData] = useState<ShopSettings>(shopSettings);
  const [saved, setSaved] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 pb-12 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">إعدادات الورشة والنظام ⚙️</h2>
        <p className="text-muted-foreground text-sm">
          تخصيص اسم الورشة، بيانات الفواتير والإيصالات، وجاهزية ربط قاعدة البيانات.
        </p>
      </div>

      {saved && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-2xl p-4 flex items-center gap-3 text-emerald-800 dark:text-emerald-300">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm font-medium">تم حفظ إعدادات الورشة بنجاح!</p>
        </div>
      )}

      {/* Shop Info Settings Form */}
      <form onSubmit={handleSubmit} className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-5">
        <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
          <Settings className="w-5 h-5 text-primary" />
          معلومات الورشة والفواتير
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">اسم الورشة / المركز</label>
            <input
              type="text"
              required
              value={formData.shopName}
              onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">رقم الهاتف الرسمي</label>
            <input
              type="text"
              required
              value={formData.shopPhone}
              onChange={(e) => setFormData({ ...formData, shopPhone: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm"
              dir="ltr"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-muted-foreground mb-1">عنوان الورشة</label>
            <input
              type="text"
              required
              value={formData.shopAddress}
              onChange={(e) => setFormData({ ...formData, shopAddress: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">الرقم الضريبي (اختياري)</label>
            <input
              type="text"
              value={formData.taxNumber || ''}
              onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-muted-foreground mb-1">ملاحظة وشروط الإيصال (تظهر أسفل فاتورة الاستلام)</label>
            <textarea
              rows={3}
              value={formData.receiptNote}
              onChange={(e) => setFormData({ ...formData, receiptNote: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-xl font-medium text-sm hover:opacity-90 transition-all shadow-sm"
          >
            <Save className="w-4 h-4" />
            حفظ التغييرات
          </button>
        </div>
      </form>

      {/* Supabase Readiness Card */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-foreground">جاهزية الربط مع Supabase</h3>
            <p className="text-xs text-muted-foreground">التخزين الحالي يعمل محلياً (LocalStorage) مع دعم كامل للربط المستقبلي</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          تم تصميم بنية البيانات في هذا النظام (TypeScript Interfaces وتوابع الحالة) لتكون جاهزة تماماً للربط بقاعدة بيانات Supabase عبر عميل <code className="bg-muted px-1.5 py-0.5 rounded text-xs">@supabase/supabase-js</code> وإنشاء الجداول التالية:
        </p>
        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1 bg-muted/40 p-4 rounded-xl">
          <li><strong className="text-foreground">repair_tickets</strong>: لتخزين بيانات تذاكر الصيانة والعملاء والحالات.</li>
          <li><strong className="text-foreground">inventory_items</strong>: لإدارة قطع الغيار والأسعار والكميات.</li>
          <li><strong className="text-foreground">workshop_expenses</strong>: لتسجيل المصروفات التشغيلية.</li>
          <li><strong className="text-foreground">shop_settings</strong>: إعدادات الورشة والفرع.</li>
        </ul>
      </div>
    </div>
  );
}
