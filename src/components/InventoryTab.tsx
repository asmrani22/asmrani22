import React, { useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { InventoryItem, ExpenseItem, RepairItem } from '@/types/repair';
import { Package, Plus, Trash2, DollarSign, TrendingUp, AlertTriangle, Tag, Receipt, Calendar } from 'lucide-react';

interface InventoryTabProps {
  inventory: InventoryItem[];
  expenses: ExpenseItem[];
  tickets: RepairItem[];
  onAddInventoryItem: (item: Omit<InventoryItem, 'id'>) => void;
  onDeleteInventoryItem: (id: string) => void;
  onAddExpense: (expense: Omit<ExpenseItem, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

export default function InventoryTab({
  inventory,
  expenses,
  tickets,
  onAddInventoryItem,
  onDeleteInventoryItem,
  onAddExpense,
  onDeleteExpense,
}: InventoryTabProps) {
  const { currencySymbol, t } = useAppSettings();
  const [activeSubTab, setActiveSubTab] = useState<'inventory' | 'expenses'>('inventory');

  // New inventory form state
  const [partName, setPartName] = useState('');
  const [category, setCategory] = useState('شاشات');
  const [quantity, setQuantity] = useState(1);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [minStock, setMinStock] = useState(2);
  const [showAddPart, setShowAddPart] = useState(false);

  // New expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState(0);
  const [expCategory, setExpCategory] = useState('إيجار ومرافق');
  const [expDate, setExpDate] = useState(new Date().toISOString().split('T')[0]);
  const [showAddExp, setShowAddExp] = useState(false);

  // Financial calculations
  const deliveredTickets = tickets.filter(t => t.status === 'تم التسليم');
  const totalRevenue = deliveredTickets.reduce((sum, t) => sum + t.expectedCost, 0);
  const totalSparePartsCost = deliveredTickets.reduce((sum, t) => sum + t.sparePartsCost, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalRevenue - totalSparePartsCost - totalExpenses;

  const handleCreatePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partName) return;
    onAddInventoryItem({
      partName,
      category,
      quantity: Number(quantity),
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      minStock: Number(minStock),
    });
    setPartName('');
    setQuantity(1);
    setPurchasePrice(0);
    setSellingPrice(0);
    setShowAddPart(false);
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle || expAmount <= 0) return;
    onAddExpense({
      title: expTitle,
      amount: Number(expAmount),
      category: expCategory,
      date: expDate,
    });
    setExpTitle('');
    setExpAmount(0);
    setShowAddExp(false);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{t('inventory.title')}</h2>
          <p className="text-muted-foreground text-sm">
            إدارة قطع الغيار، تتبع مصروفات الورشة، وحساب صافي الأرباح بدقة.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-muted p-1 rounded-xl border border-border">
          <button
            onClick={() => setActiveSubTab('inventory')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeSubTab === 'inventory' ? 'bg-card text-foreground shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            قطع الغيار والمخزون
          </button>
          <button
            onClick={() => setActiveSubTab('expenses')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeSubTab === 'expenses' ? 'bg-card text-foreground shadow-xs font-semibold' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            مصروفات الورشة والأرباح
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs">
          <p className="text-sm font-medium text-muted-foreground">إجمالي الإيرادات (المكتملة)</p>
          <h3 className="text-2xl font-extrabold text-foreground mt-1">{totalRevenue.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs">
          <p className="text-sm font-medium text-muted-foreground">تكلفة قطع الغيار المستخدمة</p>
          <h3 className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">{totalSparePartsCost.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs">
          <p className="text-sm font-medium text-muted-foreground">إجمالي مصروفات الورشة</p>
          <h3 className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">{totalExpenses.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
        <div className="bg-card rounded-2xl p-5 border border-border shadow-xs bg-gradient-to-br from-emerald-500/10 via-transparent to-transparent">
          <p className="text-sm font-medium text-muted-foreground">صافي الأرباح الصافية</p>
          <h3 className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">{netProfit.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span></h3>
        </div>
      </div>

      {activeSubTab === 'inventory' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-foreground">قائمة قطع الغيار والإكسسوارات</h3>
            <button
              onClick={() => setShowAddPart(!showAddPart)}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition-all"
            >
              <Plus className="w-4 h-4" />
              إضافة قطعة جديدة
            </button>
          </div>

          {/* Add Part Form Modal / Box */}
          {showAddPart && (
            <form onSubmit={handleCreatePart} className="bg-card p-6 rounded-2xl border border-border shadow-md space-y-4">
              <h4 className="font-bold text-base text-foreground">إضافة قطعة غيار أو إكسسوار للمخزون</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">اسم القطعة</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: شاشة iPhone 13 أصلية"
                    value={partName}
                    onChange={(e) => setPartName(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">التصنيف</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  >
                    <option value="شاشات">شاشات</option>
                    <option value="بطاريات">بطاريات</option>
                    <option value="قطع داخلية">قطع داخلية (شحن، كاميرا، صوت)</option>
                    <option value="إكسسوارات">إكسسوارات (حمايات، كفرات)</option>
                    <option value="أدوات صيانة">أدوات صيانة ومواد لاصقة</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">الكمية المتوفرة</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">سعر الشراء ({currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">سعر البيع المقترح ({currencySymbol})</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">الحد الأدنى للتنبيه</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={minStock}
                    onChange={(e) => setMinStock(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddPart(false)}
                  className="px-4 py-2 rounded-xl text-sm border border-border text-muted-foreground hover:bg-muted"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm bg-primary text-primary-foreground font-medium"
                >
                  حفظ في المخزون
                </button>
              </div>
            </form>
          )}

          {/* Inventory Table */}
          <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">اسم القطعة</th>
                    <th className="px-5 py-3.5 font-semibold">التصنيف</th>
                    <th className="px-5 py-3.5 font-semibold">الكمية</th>
                    <th className="px-5 py-3.5 font-semibold">الحد الأدنى للتنبيه</th>
                    <th className="px-5 py-3.5 font-semibold">سعر الشراء</th>
                    <th className="px-5 py-3.5 font-semibold">سعر البيع</th>
                    <th className="px-5 py-3.5 font-semibold">حالة المخزون</th>
                    <th className="px-5 py-3.5 font-semibold text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {inventory.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-muted-foreground">
                        لا توجد قطع غيار مسجلة في المخزون.
                      </td>
                    </tr>
                  ) : (
                    inventory.map((item) => {
                      const isLow = item.quantity <= item.minStock;
                      return (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-5 py-4 font-bold text-foreground flex items-center gap-2">
                            <Package className="w-4 h-4 text-primary" />
                            {item.partName}
                          </td>
                          <td className="px-5 py-4">
                            <span className="px-2.5 py-1 rounded-lg text-xs bg-secondary text-secondary-foreground font-medium">
                              {item.category}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-bold text-foreground">
                            {item.quantity}
                          </td>
                          <td className="px-5 py-4 font-mono text-muted-foreground">
                            {item.minStock}
                          </td>
                          <td className="px-5 py-4 text-muted-foreground">
                            {item.purchasePrice} {currencySymbol}
                          </td>
                          <td className="px-5 py-4 font-semibold text-foreground">
                            {item.sellingPrice} {currencySymbol}
                          </td>
                          <td className="px-5 py-4">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                منخفض ({item.quantity})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                                متوفر ({item.quantity})
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-center">
                            <button
                              onClick={() => {
                                if (confirm(`هل أنت متأكد من حذف ${item.partName}؟`)) {
                                  onDeleteInventoryItem(item.id);
                                }
                              }}
                              className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-foreground">سجل مصروفات الورشة التشغيلية</h3>
            <button
              onClick={() => setShowAddExp(!showAddExp)}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition-all"
            >
              <Plus className="w-4 h-4" />
              إضافة مصروف جديد
            </button>
          </div>

          {/* Add Expense Form Modal */}
          {showAddExp && (
            <form onSubmit={handleCreateExpense} className="bg-card p-6 rounded-2xl border border-border shadow-md space-y-4">
              <h4 className="font-bold text-base text-foreground">تسجيل مصروف جديد</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">عنوان المصروف</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: فاتورة صيانة أجهزة"
                    value={expTitle}
                    onChange={(e) => setExpTitle(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">المبلغ ({currencySymbol})</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={expAmount}
                    onChange={(e) => setExpAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">التصنيف</label>
                  <select
                    value={expCategory}
                    onChange={(e) => setExpCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  >
                    <option value="إيجار ومرافق">إيجار ومرافق (كهرباء، ماء، إنترنت)</option>
                    <option value="أدوات ومعدات">أدوات ومعدات صيانة</option>
                    <option value="رواتب">رواتب ومكافآت</option>
                    <option value="ضيافة ونثريات">ضيافة ونثريات</option>
                    <option value="أخرى">أخرى</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">التاريخ</label>
                  <input
                    type="date"
                    required
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-input rounded-xl text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddExp(false)}
                  className="px-4 py-2 rounded-xl text-sm border border-border text-muted-foreground hover:bg-muted"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm bg-primary text-primary-foreground font-medium"
                >
                  حفظ المصروف
                </button>
              </div>
            </form>
          )}

          {/* Expenses Table */}
          <div className="bg-card rounded-2xl border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">عنوان المصروف</th>
                    <th className="px-5 py-3.5 font-semibold">التصنيف</th>
                    <th className="px-5 py-3.5 font-semibold">المبلغ</th>
                    <th className="px-5 py-3.5 font-semibold">التاريخ</th>
                    <th className="px-5 py-3.5 font-semibold text-center">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {expenses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-muted-foreground">
                        لا توجد مصروفات مسجلة.
                      </td>
                    </tr>
                  ) : (
                    expenses.map((expense) => (
                      <tr key={expense.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-5 py-4 font-bold text-foreground">{expense.title}</td>
                        <td className="px-5 py-4">
                          <span className="px-2.5 py-1 rounded-lg text-xs bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 font-medium">
                            {expense.category}
                          </span>
                        </td>
                        <td className="px-5 py-4 font-bold text-rose-600 dark:text-rose-400">
                          {expense.amount.toLocaleString()} {currencySymbol}
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">
                          {expense.date}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <button
                            onClick={() => {
                              if (confirm(`هل أنت متأكد من حذف هذا المصروف؟`)) {
                                onDeleteExpense(expense.id);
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
          </div>
        </div>
      )}
    </div>
  );
}
