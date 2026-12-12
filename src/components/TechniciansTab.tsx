import React, { useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { Technician, RepairItem } from '@/types/repair';
import { 
  User, 
  Plus, 
  Trash2, 
  BadgePercent, 
  Wrench, 
  TrendingUp 
} from 'lucide-react';
import { toast } from 'sonner';

interface TechniciansTabProps {
  technicians: Technician[];
  tickets: RepairItem[];
  onAddTechnician: (tech: Omit<Technician, 'id'>) => void;
  onDeleteTechnician: (id: string) => void;
}

export default function TechniciansTab({
  technicians,
  tickets,
  onAddTechnician,
  onDeleteTechnician,
}: TechniciansTabProps) {
  const { currencySymbol, t } = useAppSettings();
  const [name, setName] = useState('');
  const [commissionPercent, setCommissionPercent] = useState(20);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || commissionPercent <= 0 || commissionPercent > 100) return;
    onAddTechnician({ name, commissionPercent: Number(commissionPercent) });
    setName('');
    toast.success('تم إضافة الفني بنجاح');
  };

  // For each technician: count of assigned tickets and commission amount
  const stats = technicians.map((tech) => {
    const assigned = tickets.filter(t => t.technicianId === tech.id);
    const sumExpected = assigned.reduce((sum, t) => sum + t.expectedCost, 0);
    const commission = Math.round(sumExpected * (tech.commissionPercent / 100));
    return {
      tech,
      ticketCount: assigned.length,
      commission,
    };
  });

  const totalCommission = stats.reduce((sum, s) => sum + s.commission, 0);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">{t('technicians.title')}</h2>
          <p className="text-muted-foreground text-sm">
            إضافة فنيي الصيانة وتحديد نسبة عمولتهم من صافي ربح الأجهزة التي أنجزوها.
          </p>
        </div>
      </div>

      {/* Add Technician Form */}
      <form onSubmit={handleAdd} className="bg-card p-6 rounded-3xl border border-border shadow-xs space-y-4 animate-in fade-in max-w-md">
        <h4 className="font-extrabold text-base text-foreground flex items-center gap-2">
          <User className="w-4 h-4 text-primary" />
          إضافة فني جديد
        </h4>
        <div>
          <label className="block text-xs font-bold text-muted-foreground mb-1.5">اسم الفني</label>
          <input
            type="text"
            required
            placeholder="مثال: خالد العتيبي"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 bg-background border border-input rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-muted-foreground mb-1.5">نسبة العمولة (%)</label>
          <div className="flex gap-3">
            {[15, 20, 25, 30].map(p => (
              <label key={p} className={`flex-1 flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer text-sm font-bold transition-colors ${
                commissionPercent === p
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted/60'
              }`}>
                <input
                  type="radio"
                  name="commissionPercent"
                  checked={commissionPercent === p}
                  onChange={() => setCommissionPercent(p)}
                  className="accent-[oklch(var(--primary))] hidden"
                />
                {p}%
              </label>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={!name || commissionPercent <= 0}
          className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          إضافة الفني
        </button>
      </form>

      {/* Technicians Table */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-extrabold text-lg text-foreground flex items-center gap-2">
            <Wrench className="w-5 h-5 text-primary" />
            قائمة الفنيين
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
              <tr>
                <th className="px-4 py-3 font-semibold">اسم الفني</th>
                <th className="px-4 py-3 font-semibold">نسبة العمولة</th>
                <th className="px-4 py-3 font-semibold">عدد الأجهزة التي أنجزها</th>
                <th className="px-4 py-3 font-semibold">إجمالي العمولة المستحقة</th>
                <th className="px-4 py-3 font-semibold text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {stats.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-muted-foreground">
                    لا توجد فنيين مسجلين.
                  </td>
                </tr>
              ) : (
                stats.map(({ tech, ticketCount, commission }) => (
                  <tr key={tech.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-4 font-bold text-foreground">{tech.name}</td>
                    <td className="px-4 py-4 font-bold text-primary font-mono">{tech.commissionPercent}%</td>
                    <td className="px-4 py-4 font-bold text-foreground font-mono">{ticketCount}</td>
                    <td className="px-4 py-4 font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                      {commission.toLocaleString()} {currencySymbol}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => {
                          if (confirm(`هل أنت متأكد من حذف ${tech.name}؟`)) {
                            onDeleteTechnician(tech.id);
                          }
                        }}
                        className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <TrendingUp className="w-4 h-4 text-primary" />
            إجمالي عمولات الفنيين:
          </div>
          <span className="font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
            {totalCommission.toLocaleString()} {currencySymbol}
          </span>
        </div>
      </div>
    </div>
  );
}
