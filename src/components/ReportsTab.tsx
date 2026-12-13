import React, { useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, ExpenseItem, InventoryItem, ShopSettings, Technician } from '@/types/repair';
import { BarChart3, Calendar, DollarSign, TrendingUp, Printer, Package, Wrench, FileSpreadsheet, Lock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { toast } from 'sonner';
import { exportMonthlyReportCsv } from '@/lib/export';

interface ReportsTabProps {
  tickets: RepairItem[];
  expenses: ExpenseItem[];
  shopSettings: ShopSettings;
  technicians: Technician[];
  isGuestMode?: boolean;
  /** Returns true when the export must be blocked (guest demo mode). */
  onBeforeExport?: () => boolean;
}

export default function ReportsTab({ tickets, expenses, shopSettings, technicians, isGuestMode, onBeforeExport }: ReportsTabProps) {
  const { currencySymbol, t } = useAppSettings();
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());

  const months = [
    { value: 1, label: 'يناير' },
    { value: 2, label: 'فبراير' },
    { value: 3, label: 'مارس' },
    { value: 4, label: 'أبريل' },
    { value: 5, label: 'مايو' },
    { value: 6, label: 'يونيو' },
    { value: 7, label: 'يوليو' },
    { value: 8, label: 'أغسطس' },
    { value: 9, label: 'سبتمبر' },
    { value: 10, label: 'أكتوبر' },
    { value: 11, label: 'نوفمبر' },
    { value: 12, label: 'ديسمبر' },
  ];

  const years = [2024, 2025, 2026, 2027];

  // Filter delivered tickets in selected month/year
  const monthTickets = tickets.filter(t => {
    if (t.status !== 'تم التسليم') return false;
    const dateStr = t.deliveredAt || t.updatedAt || t.createdAt;
    const d = new Date(dateStr);
    return d.getMonth() + 1 === Number(selectedMonth) && d.getFullYear() === Number(selectedYear);
  });

  // Filter expenses in selected month/year
  const monthExpenses = expenses.filter(e => {
    const d = new Date(e.date);
    return d.getMonth() + 1 === Number(selectedMonth) && d.getFullYear() === Number(selectedYear);
  });

  const totalRevenue = monthTickets.reduce((sum, t) => sum + t.expectedCost, 0);
  const totalSpareParts = monthTickets.reduce((sum, t) => sum + t.sparePartsCost, 0);
  const totalExp = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalRevenue - totalSpareParts - totalExp;

  // Chart data
  const chartData = [
    {
      name: months.find(m => m.value === selectedMonth)?.label || '',
      الإيرادات: totalRevenue,
      'تكلفة القطع': totalSpareParts,
      المصروفات: totalExp,
      'صافي الربح': netProfit,
    }
  ];

  // Technician report rows (shared by the on-screen table and the CSV export)
  const technicianRows = technicians.map((tech) => {
    const assigned = tickets.filter(t => t.technicianId === tech.id);
    const sumExpected = assigned.reduce((sum, t) => sum + t.expectedCost, 0);
    return {
      name: tech.name,
      commissionPercent: tech.commissionPercent,
      devicesCount: assigned.length,
      totalRevenue: sumExpected,
      commission: Math.round(sumExpected * (tech.commissionPercent / 100)),
    };
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (onBeforeExport?.()) return;
    if (monthTickets.length === 0 && monthExpenses.length === 0) {
      toast.error('لا توجد بيانات في هذا الشهر لتصديرها');
      return;
    }
    exportMonthlyReportCsv({
      shopName: shopSettings.shopName,
      monthLabel: months.find(m => m.value === selectedMonth)?.label || '',
      year: Number(selectedYear),
      monthTickets,
      monthExpenses,
      technicianRows,
      totalRevenue,
      totalSpareParts,
      totalExpenses: totalExp,
      netProfit,
      currencySymbol,
    });
    toast.success(`تم تصدير تقرير شهر ${months.find(m => m.value === selectedMonth)?.label} ${selectedYear} بنجاح إلى ملف Excel (CSV)`);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header & Selectors */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t('reports.title')}</h2>
          <p className="text-muted-foreground text-sm">
            عرض ملخص الدخل، تكاليف قطع الغيار، المصروفات، وصافي الأرباح لكل شهر.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-2 bg-background border border-input rounded-xl text-sm font-medium"
          >
            {months.map(m => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 bg-background border border-input rounded-xl text-sm font-medium font-mono"
          >
            {years.map(y => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
            onClick={handleExportCsv}
            title={isGuestMode ? 'التصدير غير متاح في وضع الزائر — أنشئ حساباً لورشتك' : 'تحميل تقرير الشهر المحدد بصيغة Excel (CSV)'}
            className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 transition-all active:scale-98"
          >
            <FileSpreadsheet className="w-4 h-4" />
            تصدير إلى Excel (CSV)
            {isGuestMode && <Lock className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-xl text-sm font-medium hover:bg-secondary/80 transition-all"
          >
            <Printer className="w-4 h-4" />
            طباعة التقرير
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs">
          <p className="text-sm font-medium text-muted-foreground">إجمالي الدخل (المُسلّمة)</p>
          <h3 className="text-2xl font-extrabold text-foreground mt-1">{totalRevenue.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs">
          <p className="text-sm font-medium text-muted-foreground">تكلفة قطع الغيار</p>
          <h3 className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{totalSpareParts.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs">
          <p className="text-sm font-medium text-muted-foreground">مصروفات الورشة</p>
          <h3 className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{totalExp.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent">
          <p className="text-sm font-medium text-muted-foreground">صافي الربح النهائي</p>
          <h3 className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{netProfit.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
      </div>

      {/* Chart Section */}
      <div className="bg-card rounded-2xl p-6 border border-border shadow-xs space-y-4">
        <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          مقارنة الإيرادات والأرباح لشهر {months.find(m => m.value === selectedMonth)?.label} {selectedYear}
        </h3>
        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="الإيرادات" fill="#0284c7" radius={[6, 6, 0, 0]} />
              <Bar dataKey="تكلفة القطع" fill="#e11d48" radius={[6, 6, 0, 0]} />
              <Bar dataKey="المصروفات" fill="#d97706" radius={[6, 6, 0, 0]} />
              <Bar dataKey="صافي الربح" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Delivered tickets table in this month */}
      <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-bold text-lg text-foreground">الأجهزة المُسلّمة خلال هذا الشهر ({monthTickets.length} أجهزة)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
              <tr>
                <th className="px-5 py-3.5 font-semibold">رقم التذكرة</th>
                <th className="px-5 py-3.5 font-semibold">العميل</th>
                <th className="px-5 py-3.5 font-semibold">الجهاز</th>
                <th className="px-5 py-3.5 font-semibold">الإيراد</th>
                <th className="px-5 py-3.5 font-semibold">تكلفة القطع</th>
                <th className="px-5 py-3.5 font-semibold">الربح الصافي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {monthTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-muted-foreground">
                    لا توجد أجهزة مُسلّمة في هذا الشهر.
                  </td>
                </tr>
              ) : (
                monthTickets.map(t => {
                  const profit = t.expectedCost - t.sparePartsCost;
                  return (
                    <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-4 font-bold text-primary font-mono">{t.ticketNumber}</td>
                      <td className="px-5 py-4 font-medium text-foreground">{t.customerName}</td>
                      <td className="px-5 py-4 text-foreground">{t.deviceBrand} {t.deviceModel}</td>
                      <td className="px-5 py-4 font-bold text-foreground">{t.expectedCost} {currencySymbol}</td>
                      <td className="px-5 py-4 text-rose-600">{t.sparePartsCost} {currencySymbol}</td>
                      <td className="px-5 py-4 font-bold text-emerald-600">{profit} {currencySymbol}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Technicians Report Table */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        <div className="p-5 border-b border-border">
          <h3 className="font-extrabold text-lg text-foreground flex items-center gap-2">
            <Wrench className="w-5 h-5 text-primary" />
            تقارير الفنيين (عدد الأجهزة وعمولتهم المستحقة)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
              <tr>
                <th className="px-5 py-3.5 font-semibold">اسم الفني</th>
                <th className="px-5 py-3.5 font-semibold">نسبة العمولة</th>
                <th className="px-5 py-3.5 font-semibold">عدد الأجهزة</th>
                <th className="px-5 py-3.5 font-semibold">إجمالي الربح المرتبط</th>
                <th className="px-5 py-3.5 font-semibold">العمولة المستحقة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {technicians.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-muted-foreground">
                    لا توجد فنيين مسجلين.
                  </td>
                </tr>
              ) : (
                technicianRows.map((row) => (
                  <tr key={row.name} className="hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-4 font-bold text-foreground">{row.name}</td>
                    <td className="px-5 py-4 font-bold text-primary font-mono">{row.commissionPercent}%</td>
                    <td className="px-5 py-4 font-bold text-foreground font-mono">{row.devicesCount}</td>
                    <td className="px-5 py-4 font-bold text-foreground">{row.totalRevenue.toLocaleString()} {currencySymbol}</td>
                    <td className="px-5 py-4 font-bold text-emerald-600 dark:text-emerald-400">{row.commission.toLocaleString()} {currencySymbol}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
