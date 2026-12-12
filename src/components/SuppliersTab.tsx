import React, { useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { Supplier } from '@/types/repair';
import { 
  Package, 
  Plus, 
  Trash2, 
  Wallet, 
  AlertTriangle, 
  Building2, 
  Landmark, 
  CreditCard, 
  Banknote 
} from 'lucide-react';
import { toast } from 'sonner';

interface SuppliersTabProps {
  suppliers: Supplier[];
  onAddSupplier: (supplier: Omit<Supplier, 'id'>) => void;
  onAddPurchase: (supplierId: string, amount: number, method: 'آجل' | 'نقداً') => void;
  onRecordPayment: (supplierId: string, amount: number) => void;
  onDeleteSupplier: (id: string) => void;
}

export default function SuppliersTab({
  suppliers,
  onAddSupplier,
  onAddPurchase,
  onRecordPayment,
  onDeleteSupplier,
}: SuppliersTabProps) {
  const { currencySymbol, t } = useAppSettings();
  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // New purchase form
  const [purchaseSupplierId, setPurchaseSupplierId] = useState('');
  const [purchaseAmount, setPurchaseAmount] = useState(0);
  const [purchaseMethod, setPurchaseMethod] = useState<'آجل' | 'نقداً'>('آجل');

  // Record payment form
  const [paymentSupplierId, setPaymentSupplierId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState(0);

  // Total outstanding
  const totalRemaining = suppliers.reduce((sum, s) => sum + s.remainingAmount, 0);
  const totalPurchased = suppliers.reduce((sum, s) => sum + s.purchaseAmount, 0);
  const totalPaid = suppliers.reduce((sum, s) => sum + s.paidAmount, 0);

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) return;
    onAddSupplier({ name, phone, purchaseAmount: 0, paidAmount: 0, remainingAmount: 0 });
    setName('');
    setPhone('');
    setShowAddSupplier(false);
    toast.success('تم إضافة المورد بنجاح');
  };

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseSupplierId || purchaseAmount <= 0) return;
    onAddPurchase(purchaseSupplierId, Number(purchaseAmount), purchaseMethod);
    setPurchaseAmount(0);
    setPurchaseSupplierId('');
    setPurchaseMethod('آجل');
    toast.success('تم تسجيل فاتورة شراء جديدة');
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentSupplierId || paymentAmount <= 0) return;
    const supplier = suppliers.find(s => s.id === paymentSupplierId);
    if (!supplier) return;
    if (paymentAmount > supplier.remainingAmount) {
      toast.error('المبلغ المدفوع أكبر من الرصيد المتبقي');
      return;
    }
    onRecordPayment(paymentSupplierId, Number(paymentAmount));
    setPaymentAmount(0);
    setPaymentSupplierId('');
    toast.success('تم تسجيل الدفعة المسددة');
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground">{t('suppliers.title')}</h2>
          <p className="text-muted-foreground text-sm">
            إدارة الموردين وتسجيل فواتير الشراء والدفعات المسددة، مع متابعة الرصيد المتبقي.
          </p>
        </div>
        <button
          onClick={() => setShowAddSupplier(!showAddSupplier)}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98"
        >
          <Plus className="w-4 h-4" />
          إضافة مورد جديد
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card rounded-3xl p-5 border border-border shadow-xs space-y-1">
          <p className="text-sm font-bold text-muted-foreground">إجمالي الديون المستحقة للتجار</p>
          <h3 className="text-3xl font-black text-rose-600 dark:text-rose-400 font-mono">
            {totalRemaining.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span>
          </h3>
          <p className="text-xs text-muted-foreground font-medium">مجموع باقي المدفوعات لكل تاجر</p>
        </div>
        <div className="bg-card rounded-3xl p-5 border border-border shadow-xs space-y-1">
          <p className="text-sm font-bold text-muted-foreground">إجمالي فواتير الشراء</p>
          <h3 className="text-3xl font-black text-foreground font-mono">
            {totalPurchased.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span>
          </h3>
          <p className="text-xs text-muted-foreground font-medium">المبلغ الإجمالي للمشتريات</p>
        </div>
        <div className="bg-card rounded-3xl p-5 border border-border shadow-xs space-y-1">
          <p className="text-sm font-bold text-muted-foreground">إجمالي الدفعات المسددة</p>
          <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
            {totalPaid.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span>
          </h3>
          <p className="text-xs text-muted-foreground font-medium">إجمالي تم السداد</p>
        </div>
      </div>

      {/* Add Supplier Form */}
      {showAddSupplier && (
        <form onSubmit={handleCreateSupplier} className="bg-card p-6 rounded-3xl border border-border shadow-md space-y-4 animate-in fade-in">
          <h4 className="font-extrabold text-base text-foreground">إضافة مورد جديد</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1.5">اسم التاجر / الشركة</label>
              <input
                type="text"
                required
                placeholder="مثال: مصنع السلام لقطع الغيار"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-background border border-input rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1.5">رقم هاتف التاجر</label>
              <input
                type="text"
                required
                placeholder="+966500000000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 bg-background border border-input rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddSupplier(false)}
              className="px-4 py-2 rounded-xl text-sm border border-border text-muted-foreground hover:bg-muted"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm bg-primary text-primary-foreground font-bold hover:opacity-95 transition-all"
            >
              حفظ
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Suppliers Table */}
        <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
          <div className="p-5 border-b border-border">
            <h3 className="font-extrabold text-lg text-foreground flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              قائمة الموردين
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-semibold">اسم التاجر</th>
                  <th className="px-4 py-3 font-semibold">رقم الهاتف</th>
                  <th className="px-4 py-3 font-semibold">إجمالي الفواتير</th>
                  <th className="px-4 py-3 font-semibold">المبلغ المدفوع</th>
                  <th className="px-4 py-3 font-semibold">الرصيد المتبقي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {suppliers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-muted-foreground">
                      لا توجد موردين مسجلين.
                    </td>
                  </tr>
                ) : (
                  suppliers.map((s) => (
                    <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-4 font-bold text-foreground">{s.name}</td>
                      <td className="px-4 py-4 font-mono text-muted-foreground">{s.phone}</td>
                      <td className="px-4 py-4 font-bold text-foreground">{s.purchaseAmount.toLocaleString()} {currencySymbol}</td>
                      <td className="px-4 py-4 font-semibold text-emerald-600 dark:text-emerald-400">{s.paidAmount.toLocaleString()} {currencySymbol}</td>
                      <td className={s.remainingAmount > 0 ? 'px-4 py-4 font-bold text-rose-600 dark:text-rose-400' : 'px-4 py-4 font-semibold text-emerald-600'}>
                        {s.remainingAmount.toLocaleString()} {currencySymbol}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Forms: Add Purchase & Record Payment */}
        <div className="space-y-6">
          <form onSubmit={handleAddPurchase} className="bg-card p-6 rounded-3xl border border-border shadow-xs space-y-4 animate-in fade-in">
            <h4 className="font-extrabold text-base text-foreground flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" />
              فاتورة شراء جديدة من مورد
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">المورد</label>
                <select
                  value={purchaseSupplierId}
                  onChange={(e) => setPurchaseSupplierId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">اختر المورد</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">المبلغ ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={purchaseAmount}
                  onChange={(e) => setPurchaseAmount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-muted-foreground mb-1.5">طريقة الدفع للفاتورة</label>
              <div className="flex gap-3">
                {(['آجل', 'نقداً'] as const).map(method => (
                  <label key={method} className={`flex-1 flex items-center gap-2 px-4 py-2.5 rounded-xl border cursor-pointer text-sm font-bold transition-colors ${
                    purchaseMethod === method
                      ? 'bg-primary/10 border-primary text-primary'
                      : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted/60'
                  }`}>
                    <input
                      type="radio"
                      name="purchaseMethod"
                      checked={purchaseMethod === method}
                      onChange={() => setPurchaseMethod(method)}
                      className="accent-[oklch(var(--primary))] hidden"
                    />
                    {method}
                  </label>
                ))}
              </div>
            </div>
            <button
              type="submit"
              disabled={!purchaseSupplierId}
              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              تسجيل الفاتورة
            </button>
          </form>

          <form onSubmit={handleRecordPayment} className="bg-card p-6 rounded-3xl border border-border shadow-xs space-y-4 animate-in fade-in">
            <h4 className="font-extrabold text-base text-foreground flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              تسجيل دفعة مسددة
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">المورد</label>
                <select
                  value={paymentSupplierId}
                  onChange={(e) => setPaymentSupplierId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">اختر المورد</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} (رصيد: {s.remainingAmount} {currencySymbol})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground mb-1.5">المبلغ المسدد ({currencySymbol})</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={!paymentSupplierId}
              className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-md shadow-emerald-600/25 hover:opacity-95 transition-all active:scale-98 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              تسجيل الدفعة
            </button>
          </form>
        </div>
      </div>

      {/* Danger zone info */}
      <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-3xl p-5 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
        <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">
          الرصيد المتبقي لكل تاجر هو ما لم يتم دفعه مقابل إجمالي فواتير الشراء.
        </p>
      </div>
    </div>
  );
}
