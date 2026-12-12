import React from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, InventoryItem, ExpenseItem } from '@/types/repair';
import { 
  Wrench, 
  CheckCircle2, 
  Truck, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle, 
  Package, 
  Clock, 
  Smartphone, 
  ArrowLeft,
  Calendar,
  Tag
} from 'lucide-react';

interface DashboardTabProps {
  tickets: RepairItem[];
  inventory: InventoryItem[];
  expenses: ExpenseItem[];
  onOpenAddModal: () => void;
  onSelectTicket: (ticket: RepairItem) => void;
  onSelectTicketForSplit?: (ticket: RepairItem) => void;
  onPrintReceipt: (ticket: RepairItem) => void;
  onPrintSticker?: (ticket: RepairItem) => void;
  onSendWhatsApp: (ticket: RepairItem) => void;
  onChangeTab: (tab: string) => void;
  onGoToTickets?: (statusFilter: string) => void;
}

export default function DashboardTab({
  tickets,
  inventory,
  expenses,
  onOpenAddModal,
  onSelectTicket,
  onSelectTicketForSplit,
  onPrintReceipt,
  onPrintSticker,
  onSendWhatsApp,
  onChangeTab,
  onGoToTickets,
}: DashboardTabProps) {
  const { currencySymbol, t } = useAppSettings();
  // Calculations
  const underRepairCount = tickets.filter(t => ['قيد الفحص', 'جاري الإصلاح', 'بانتظار قطعة غيار'].includes(t.status)).length;
  const readyCount = tickets.filter(t => t.status === 'جاهز للتسليم').length;
  
  // Delivered today
  const todayStr = new Date().toISOString().split('T')[0];
  const deliveredTodayCount = tickets.filter(t => {
    if (t.status !== 'تم التسليم') return false;
    const dateToCheck = t.deliveredAt || t.updatedAt;
    return dateToCheck.startsWith(todayStr);
  }).length;

  // Total Revenue (delivered tickets)
  const deliveredTickets = tickets.filter(t => t.status === 'تم التسليم');
  const totalRevenue = deliveredTickets.reduce((sum, t) => sum + t.expectedCost, 0);
  const totalSparePartsCost = deliveredTickets.reduce((sum, t) => sum + t.sparePartsCost, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = totalRevenue - totalSparePartsCost - totalExpenses;

  // Low stock inventory count
  const lowStockCount = inventory.filter(item => item.quantity <= item.minStock).length;

  // Recent tickets (latest 5)
  const recentTickets = [...tickets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'قيد الفحص':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300">{t('status.قيد الفحص')}</span>;
      case 'جاري الإصلاح':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300">{t('status.جاري الإصلاح')}</span>;
      case 'بانتظار قطعة غيار':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300">{t('status.بانتظار قطعة غيار')}</span>;
      case 'جاهز للتسليم':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300">{t('status.جاهز للتسليم')}</span>;
      case 'تم التسليم':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-300">{t('status.تم التسليم')}</span>;
      case 'مرفوض/لا يصلح':
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300">{t('status.مرفوض/لا يصلح')}</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">{t(`status.${status}`)}</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-card rounded-3xl p-6 border border-border/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-foreground">{t('dashboard.welcome')}</h2>
          <p className="text-muted-foreground mt-1 text-sm font-medium">
            {t('dashboard.welcomeSub')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenAddModal}
            className="bg-primary text-primary-foreground px-5 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all flex items-center gap-2 active:scale-98"
          >
            <Wrench className="w-4 h-4" />
            {t('dashboard.newDevice')}
          </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Under repair */}
        <div onClick={() => onGoToTickets?.('قيد الإصلاح')} role="button" tabIndex={0} className="bg-card rounded-3xl p-5 border border-border shadow-xs flex items-center justify-between hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer active:scale-[0.98] hover:border-amber-300 dark:hover:border-amber-800">
          <div className="space-y-1">
            <p className="text-sm font-bold text-muted-foreground">{t('dashboard.underRepair')}</p>
            <h3 className="text-3xl font-black text-foreground font-mono">{underRepairCount}</h3>
            <p className="text-xs text-amber-600 dark:text-amber-400 font-bold">{t('dashboard.underRepairSub')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shadow-xs">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* 2. Ready for pickup */}
        <div onClick={() => onGoToTickets?.('جاهز للتسليم')} role="button" tabIndex={0} className="bg-card rounded-3xl p-5 border border-border shadow-xs flex items-center justify-between hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer active:scale-[0.98] hover:border-emerald-300 dark:hover:border-emerald-800">
          <div className="space-y-1">
            <p className="text-sm font-bold text-muted-foreground">{t('dashboard.ready')}</p>
            <h3 className="text-3xl font-black text-foreground font-mono">{readyCount}</h3>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">{t('dashboard.readySub')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* 3. Delivered today */}
        <div onClick={() => onGoToTickets?.('تم التسليم')} role="button" tabIndex={0} className="bg-card rounded-3xl p-5 border border-border shadow-xs flex items-center justify-between hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer active:scale-[0.98] hover:border-blue-300 dark:hover:border-blue-800">
          <div className="space-y-1">
            <p className="text-sm font-bold text-muted-foreground">{t('dashboard.deliveredToday')}</p>
            <h3 className="text-3xl font-black text-foreground font-mono">{deliveredTodayCount}</h3>
            <p className="text-xs text-blue-600 dark:text-blue-400 font-bold">{t('dashboard.deliveredTodaySub')}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        {/* 4. Net Profit & Revenue */}
        <div onClick={() => onChangeTab('reports')} role="button" tabIndex={0} className="bg-card rounded-3xl p-5 border border-border shadow-xs flex items-center justify-between hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer active:scale-[0.98] hover:border-emerald-300 dark:hover:border-emerald-800">
          <div className="space-y-1">
            <p className="text-sm font-bold text-muted-foreground">{t('dashboard.netProfit')}</p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
              {netProfit.toLocaleString()} <span className="text-xs font-normal">{currencySymbol}</span>
            </h3>
            <p className="text-xs text-muted-foreground font-mono">{t('dashboard.revenue')}: {totalRevenue.toLocaleString()} {currencySymbol}</p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Low stock alert list */}
      {lowStockCount > 0 && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-3xl p-5 space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-rose-900 dark:text-rose-200 text-sm">{t('dashboard.lowStock')}</h4>
                <p className="text-xs text-rose-700 dark:text-rose-300">يوجد {lowStockCount} قطع تحت الحد الأدنى وتحتاج إعادة طلب:</p>
              </div>
            </div>
            <button
              onClick={() => onChangeTab('inventory')}
              className="text-xs font-bold bg-rose-600 text-white px-3.5 py-2 rounded-xl hover:bg-rose-700 transition-all"
            >
              {t('dashboard.manageInventory')}
            </button>
          </div>
          <div className="bg-white dark:bg-card rounded-2xl border border-rose-200 dark:border-rose-900/60 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 uppercase text-xs border-b border-rose-200 dark:border-rose-900/60">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">{t('dashboard.partName')}</th>
                    <th className="px-4 py-2.5 font-semibold">{t('dashboard.availableQty')}</th>
                    <th className="px-4 py-2.5 font-semibold">{t('dashboard.minStock')}</th>
                    <th className="px-4 py-2.5 font-semibold text-center">{t('dashboard.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rose-100 dark:divide-rose-900/40">
                  {inventory.filter(item => item.quantity <= item.minStock).map(item => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-bold text-rose-900 dark:text-rose-200">{item.partName}</td>
                      <td className="px-4 py-2.5 font-mono text-rose-700 dark:text-rose-400">{item.quantity}</td>
                      <td className="px-4 py-2.5 font-mono text-rose-700 dark:text-rose-400">{item.minStock}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-200 text-rose-900 dark:bg-rose-900/60 dark:text-rose-200">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {t('dashboard.outOfStock')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Recent Tickets Section */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-lg text-foreground">{t('dashboard.recentTickets')}</h3>
            <p className="text-xs text-muted-foreground">{t('dashboard.recentTicketsSub')}</p>
          </div>
          <button
            onClick={() => onChangeTab('tickets')}
            className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
          >
            {t('dashboard.viewAllTickets')}
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Mobile recent ticket cards */}
        <div className="md:hidden divide-y divide-border">
          {recentTickets.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground text-sm">{t('dashboard.noTickets')}</p>
          ) : (
            recentTickets.map((ticket) => {
              const rem = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - (ticket.depositAmount || 0));
              return (
                <div key={ticket.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => onSelectTicketForSplit?.(ticket)}
                      className="font-black text-primary font-mono"
                    >
                      {ticket.ticketNumber}
                    </button>
                    {getStatusBadge(ticket.status)}
                  </div>
                  <div className="font-bold text-foreground text-sm">
                    {ticket.customerName}
                    <span dir="ltr" className="text-xs text-muted-foreground font-mono ms-2">{ticket.customerPhone}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Smartphone className="w-4 h-4 text-primary shrink-0" />
                    {ticket.deviceBrand} {ticket.deviceModel}
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="font-bold text-foreground">{ticket.expectedCost} {currencySymbol}</span>
                    {rem > 0 ? (
                      <span className="text-amber-600 font-semibold">{t('dashboard.remaining')}: {rem} {currencySymbol}</span>
                    ) : (
                      <span className="text-emerald-600 font-semibold">{t('dashboard.fullyPaid')}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    {onPrintSticker && (
                      <button
                        onClick={() => onPrintSticker(ticket)}
                        title="طباعة ملصق"
                        className="p-2.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 flex items-center justify-center transition-all"
                      >
                        <Tag className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onSendWhatsApp(ticket)}
                      title="واتساب"
                      className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 flex items-center justify-center transition-all"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.758.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                      </svg>
                    </button>
                    <button
                      onClick={() => onPrintReceipt(ticket)}
                      title="طباعة إيصال"
                      className="p-2.5 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 flex items-center justify-center transition-all"
                    >
                      <PrinterIcon className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onSelectTicket(ticket)}
                      title="تعديل التفاصيل"
                      className="p-2.5 rounded-xl bg-muted text-foreground hover:bg-muted/80 flex items-center justify-center transition-all"
                    >
                      <EditIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="overflow-x-auto hidden md:block">
          <table className="w-full text-right text-sm">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-xs">
              <tr>
                <th className="px-5 py-3.5 font-bold">{t('dashboard.ticketNumber')}</th>
                <th className="px-5 py-3.5 font-bold">{t('dashboard.customer')}</th>
                <th className="px-5 py-3.5 font-bold">{t('dashboard.device')}</th>
                <th className="px-5 py-3.5 font-bold">{t('dashboard.fault')}</th>
                <th className="px-5 py-3.5 font-bold">{t('dashboard.account')}</th>
                <th className="px-5 py-3.5 font-bold">{t('dashboard.status')}</th>
                <th className="px-5 py-3.5 font-bold text-center">{t('dashboard.quickActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentTickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-muted-foreground">
                    {t('dashboard.noTickets')}
                  </td>
                </tr>
              ) : (
                recentTickets.map((ticket) => {
                  const rem = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - (ticket.depositAmount || 0));
                  return (
                    <tr key={ticket.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-4">
                        <button
                          onClick={() => onSelectTicketForSplit?.(ticket)}
                          className="font-black text-primary font-mono hover:underline"
                          title="عرض التفاصيل"
                        >
                          {ticket.ticketNumber}
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-foreground">{ticket.customerName}</div>
                        <div className="text-xs text-muted-foreground font-mono" dir="ltr">{ticket.customerPhone}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-bold text-foreground flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-primary" />
                          {ticket.deviceBrand} {ticket.deviceModel}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground max-w-xs truncate">{ticket.faultDescription}</td>
                      <td className="px-5 py-4 font-bold text-foreground font-mono">
                        <div>{ticket.expectedCost} {currencySymbol}</div>
                        {rem > 0 ? (
                          <div className="text-[11px] text-amber-600 font-semibold">{t('dashboard.remaining')}: {rem} {currencySymbol}</div>
                        ) : (
                          <div className="text-[11px] text-emerald-600 font-semibold">{t('dashboard.fullyPaid')}</div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {getStatusBadge(ticket.status)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {onPrintSticker && (
                            <button
                              onClick={() => onPrintSticker(ticket)}
                              title="طباعة ملصق (Sticker)"
                              className="w-8 h-8 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 flex items-center justify-center transition-all"
                            >
                              <Tag className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => onSendWhatsApp(ticket)}
                            title="إشعار واتساب"
                            className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 flex items-center justify-center transition-all"
                          >
                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                            </svg>
                          </button>
                          <button
                            onClick={() => onPrintReceipt(ticket)}
                            title="طباعة إيصال"
                            className="w-8 h-8 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 flex items-center justify-center transition-all"
                          >
                            <PrinterIcon className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onSelectTicket(ticket)}
                            title="تعديل التفاصيل"
                            className="w-8 h-8 rounded-lg bg-muted text-foreground hover:bg-muted/80 flex items-center justify-center transition-all"
                          >
                            <EditIcon className="w-4 h-4" />
                          </button>
                        </div>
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
  );
}

function PrinterIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9"></polyline>
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
      <rect x="6" y="14" width="12" height="8"></rect>
    </svg>
  );
}

function EditIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
    </svg>
  );
}
