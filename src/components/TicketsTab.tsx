import React, { useState } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, RepairStatus, Technician } from '@/types/repair';
import { 
  Search, 
  Filter, 
  Plus, 
  Smartphone, 
  Phone, 
  Printer, 
  MessageSquare, 
  Edit, 
  Trash2, 
  CheckCircle, 
  Clock, 
  Wrench, 
  Copy, 
  Check, 
  Tag, 
  Camera, 
  KeyRound, 
  ShieldCheck,
  Eye,
  X,
  Send,
  Link2,
  FileSpreadsheet,
  Lock
} from 'lucide-react';
import { toast } from 'sonner';
import { normalizePhoneForWhatsApp } from '@/lib/countries';
import { exportTicketsToCsv } from '@/lib/export';

interface TicketsTabProps {
  tickets: RepairItem[];
  onOpenAddModal: () => void;
  onUpdateStatus: (ticketId: string, newStatus: RepairStatus) => void;
  onDeleteTicket: (ticketId: string) => void;
  onSelectTicket: (ticket: RepairItem) => void;
  onSelectTicketForSplit?: (ticket: RepairItem) => void;
  onPrintReceipt: (ticket: RepairItem) => void;
  onPrintSticker: (ticket: RepairItem) => void;
  onSendWhatsApp: (ticket: RepairItem) => void;
  onOpenTracking: (ticketNumber: string) => void;
  statusFilter?: string;
  onStatusFilterChange?: (status: string) => void;
  ticketClickSelectsOnly?: boolean;
  technicians?: Technician[];
  isGuestMode?: boolean;
  /** Returns true when the export must be blocked (guest demo mode). */
  onBeforeExport?: () => boolean;
}

const allStatuses: RepairStatus[] = [
  'قيد الفحص',
  'جاري الإصلاح',
  'بانتظار قطعة غيار',
  'جاهز للتسليم',
  'تم التسليم',
  'مرفوض/لا يصلح',
];

export default function TicketsTab({
  tickets,
  onOpenAddModal,
  onUpdateStatus,
  onDeleteTicket,
  onSelectTicket,
  onSelectTicketForSplit,
  onPrintReceipt,
  onPrintSticker,
  onSendWhatsApp,
  onOpenTracking,
  statusFilter: controlledStatusFilter,
  onStatusFilterChange,
  ticketClickSelectsOnly,
  technicians,
  isGuestMode,
  onBeforeExport,
}: TicketsTabProps) {
  const { currencySymbol, t, settings, language } = useAppSettings();
  const [searchQuery, setSearchQuery] = useState('');
  const [internalStatusFilter, setInternalStatusFilter] = useState<string>('الكل');
  const statusFilter = controlledStatusFilter ?? internalStatusFilter;
  const setStatusFilter = onStatusFilterChange ?? setInternalStatusFilter;
  const [brandFilter, setBrandFilter] = useState<string>('الكل');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activePhotoPreview, setActivePhotoPreview] = useState<string[] | null>(null);

  const brands = ['الكل', ...Array.from(new Set(tickets.map(t => t.deviceBrand)))];

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = 
      ticket.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.customerPhone.includes(searchQuery) ||
      ticket.deviceModel.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ticket.faultDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ticket.imei && ticket.imei.toLowerCase().includes(searchQuery.toLowerCase()));

    const activeStatuses: RepairStatus[] = ['قيد الفحص', 'جاري الإصلاح', 'بانتظار قطعة غيار'];
    const matchesStatus =
      statusFilter === 'الكل' ||
      (statusFilter === 'قيد الإصلاح' ? activeStatuses.includes(ticket.status) : ticket.status === statusFilter);
    const matchesBrand = brandFilter === 'الكل' || ticket.deviceBrand === brandFilter;

    return matchesSearch && matchesStatus && matchesBrand;
  });

  const getTrackingUrl = (ticketNumber: string) =>
    `${window.location.origin}/track?track=${ticketNumber}`;

  const handleExportCsv = () => {
    if (onBeforeExport?.()) return;
    if (filteredTickets.length === 0) {
      toast.error('لا توجد تذاكر مطابقة للبحث الحالي لتصديرها');
      return;
    }
    const count = exportTicketsToCsv(filteredTickets, { technicians, currencySymbol });
    toast.success(`تم تصدير ${count} تذكرة بنجاح إلى ملف Excel (CSV) باللغة العربية`);
  };

  const handleCopyTrackingLink = (ticketNumber: string, id: string) => {
    const url = getTrackingUrl(ticketNumber);
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success(`تم نسخ رابط التتبع للتذكرة ${ticketNumber}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendTrackingWhatsApp = (ticket: RepairItem) => {
    const trackingUrl = getTrackingUrl(ticket.ticketNumber);
    const message = language === 'en'
      ? `Hello ${ticket.customerName} 👋\nYou can track the repair status of your device (${ticket.deviceBrand} ${ticket.deviceModel}) directly via this link:\n${trackingUrl}\nTracking code / Ticket number: ${ticket.ticketNumber}\nThank you for trusting ${settings.shopName} 🛠️`
      : `مرحباً ${ticket.customerName} 👋\nيمكنك تتبع حالة صيانة جهازك (${ticket.deviceBrand} ${ticket.deviceModel}) مباشرة عبر رابط التتبع:\n${trackingUrl}\nكود المتابعة / رقم التذكرة: ${ticket.ticketNumber}\nشكراً لثقتكم بـ ${settings.shopName} 🛠️`;
    const phone = normalizePhoneForWhatsApp(ticket.customerPhone, settings.countryId);
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const getStatusBadge = (status: RepairStatus) => {
    switch (status) {
      case 'قيد الفحص':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300">{t('status.قيد الفحص')}</span>;
      case 'جاري الإصلاح':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200 dark:bg-blue-950/50 dark:text-blue-300">{t('status.جاري الإصلاح')}</span>;
      case 'بانتظار قطعة غيار':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300">{t('status.بانتظار قطعة غيار')}</span>;
      case 'جاهز للتسليم':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300">{t('status.جاهز للتسليم')}</span>;
      case 'تم التسليم':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:text-slate-300">{t('status.تم التسليم')}</span>;
      case 'مرفوض/لا يصلح':
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300">{t('status.مرفوض/لا يصلح')}</span>;
      default:
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-foreground">{t('tickets.title')}</h2>
          <p className="text-muted-foreground text-sm">
            {t('tickets.subtitle')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            title={isGuestMode ? 'التصدير غير متاح في وضع الزائر — أنشئ حساباً لورشتك' : 'تحميل التذاكر المعروضة حالياً بصيغة Excel (CSV)'}
            className="flex items-center gap-2 bg-emerald-600 text-white px-5 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-emerald-600/25 hover:bg-emerald-700 transition-all active:scale-98"
          >
            <FileSpreadsheet className="w-4 h-4" />
            تصدير إلى Excel (CSV)
            {isGuestMode && <Lock className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98"
          >
            <Plus className="w-4 h-4" />
            {t('tickets.addNew')}
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-card rounded-2xl p-4 border border-border shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative md:col-span-1">
            <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder={t('tickets.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="الكل">{t('tickets.allStatuses')}</option>
              <option value="قيد الإصلاح">{t('tickets.activeRepair')}</option>
              {allStatuses.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="الكل">{t('tickets.allBrands')}</option>
              {brands.filter(b => b !== 'الكل').map(brand => (
                <option key={brand} value={brand}>{brand}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table / Mobile Cards */}
      <div className="bg-card rounded-3xl border border-border shadow-xs overflow-hidden">
        {/* Mobile ticket cards (touch-friendly) */}
        <div className="md:hidden divide-y divide-border">
          {filteredTickets.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-muted-foreground">
              <Wrench className="w-10 h-10 text-muted-foreground/40" />
              <p className="font-bold text-base">{t('tickets.noMatch')}</p>
            </div>
          ) : (
            filteredTickets.map((ticket) => {
              const rem = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - (ticket.depositAmount || 0));
              return (
                <div key={ticket.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        if (onSelectTicketForSplit) onSelectTicketForSplit(ticket);
                        if (!ticketClickSelectsOnly) onOpenTracking(ticket.ticketNumber);
                      }}
                      className="font-extrabold text-primary font-mono text-base"
                    >
                      {ticket.ticketNumber}
                    </button>
                    {getStatusBadge(ticket.status)}
                  </div>
                  <div className="font-bold text-foreground text-sm">
                    {ticket.customerName}
                    <a href={`tel:${ticket.customerPhone}`} className="text-xs text-muted-foreground font-mono ms-2" dir="ltr">
                      {ticket.customerPhone}
                    </a>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-foreground">
                    <Smartphone className="w-4 h-4 text-primary shrink-0" />
                    {ticket.deviceBrand} {ticket.deviceModel}
                  </div>
                  <p className="text-xs text-muted-foreground">العطل: {ticket.faultDescription}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono">
                    <span className="font-bold text-foreground">الإجمالي: {ticket.expectedCost} {currencySymbol}</span>
                    <span className="text-emerald-600 dark:text-emerald-400">المدفوع: {ticket.depositAmount || 0} {currencySymbol}</span>
                    {rem > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400 font-bold">المتبقي: {rem} {currencySymbol}</span>
                    ) : (
                      <span className="text-emerald-600 font-bold">مدفوع بالكامل ✓</span>
                    )}
                    {ticket.photos && ticket.photos.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActivePhotoPreview(ticket.photos!)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 font-bold"
                      >
                        <Camera className="w-3 h-3" />
                        {ticket.photos.length} صور
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyTrackingLink(ticket.ticketNumber, ticket.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 transition-all"
                    >
                      {copiedId === ticket.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
                      {copiedId === ticket.id ? 'تم النسخ' : 'نسخ رابط التتبع'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendTrackingWhatsApp(ticket)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-all"
                    >
                      <Send className="w-3.5 h-3.5" />
                      إرسال رابط التتبع واتساب
                    </button>
                  </div>
                  <select
                    value={ticket.status}
                    onChange={(e) => onUpdateStatus(ticket.id, e.target.value as RepairStatus)}
                    className="w-full text-xs bg-muted border border-border rounded-lg px-2 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {allStatuses.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5 pt-0.5">
                    <button
                      onClick={() => onPrintSticker(ticket)}
                      title="طباعة ملصق الجهاز"
                      className="p-2.5 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-all"
                    >
                      <Tag className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onSendWhatsApp(ticket)}
                      title="واتساب"
                      className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition-all"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onPrintReceipt(ticket)}
                      title="إيصال"
                      className="p-2.5 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-all"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onSelectTicket(ticket)}
                      title="تعديل"
                      className="p-2.5 rounded-xl bg-muted text-foreground hover:bg-muted/80 transition-all"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`هل أنت متأكد من حذف التذكرة ${ticket.ticketNumber}؟`)) {
                          onDeleteTicket(ticket.id);
                        }
                      }}
                      title="حذف"
                      className="p-2.5 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all ms-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="overflow-x-auto hidden md:block">
          <table className="w-full text-right text-sm">
            <thead className="bg-muted/50 text-muted-foreground uppercase text-xs border-b border-border">
              <tr>
                <th className="px-5 py-3.5 font-bold">رقم التذكرة</th>
                <th className="px-5 py-3.5 font-bold">العميل ورقم الهاتف</th>
                <th className="px-5 py-3.5 font-bold">الجهاز والعطل</th>
                <th className="px-5 py-3.5 font-bold">الحسابات (الإجمالي / العربون / المتبقي)</th>
                <th className="px-5 py-3.5 font-bold">الحالة</th>
                <th className="px-5 py-3.5 font-bold text-center">الإجراءات والطباعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Wrench className="w-10 h-10 text-muted-foreground/40" />
                      <p className="font-bold text-base">{t('tickets.noMatch')}</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTickets.map((ticket) => {
                  const rem = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - (ticket.depositAmount || 0));
                  return (
                    <tr key={ticket.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-4">
                        <button
                          onClick={() => {
                            if (onSelectTicketForSplit) onSelectTicketForSplit(ticket);
                            if (!ticketClickSelectsOnly) onOpenTracking(ticket.ticketNumber);
                          }}
                          className="font-extrabold text-primary hover:underline font-mono text-left block text-base"
                        >
                          {ticket.ticketNumber}
                        </button>
                        <button
                          onClick={() => handleCopyTrackingLink(ticket.ticketNumber, ticket.id)}
                          className="text-[11px] text-muted-foreground hover:text-primary flex items-center gap-1 mt-1"
                          title="نسخ رابط تتبع العميل"
                        >
                          {copiedId === ticket.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-600 font-semibold">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>نسخ رابط التتبع</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleSendTrackingWhatsApp(ticket)}
                          className="text-[11px] text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 flex items-center gap-1 mt-1 font-semibold"
                          title="إرسال رابط التتبع عبر واتساب"
                        >
                          <Send className="w-3 h-3" />
                          <span>إرسال رابط التتبع واتساب</span>
                        </button>
                      </td>

                      <td className="px-5 py-4">
                        <div className="font-bold text-foreground">{ticket.customerName}</div>
                        <a
                          href={`tel:${ticket.customerPhone}`}
                          className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1 mt-0.5 font-mono"
                          dir="ltr"
                        >
                          <Phone className="w-3 h-3" />
                          {ticket.customerPhone}
                        </a>
                      </td>

                      <td className="px-5 py-4 max-w-xs">
                        <div className="font-bold text-foreground flex items-center gap-1.5">
                          <Smartphone className="w-4 h-4 text-primary" />
                          {ticket.deviceBrand} {ticket.deviceModel}
                        </div>
                        <div className="text-xs text-muted-foreground truncate mt-0.5" title={ticket.faultDescription}>
                          العطل: {ticket.faultDescription}
                        </div>

                        {/* Meta tags: Lock code, Photos, Warranty */}
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {ticket.devicePasscode && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted text-[10px] font-mono text-foreground font-semibold">
                              <KeyRound className="w-3 h-3 text-muted-foreground" />
                              {ticket.devicePasscode}
                            </span>
                          )}

                          {ticket.warrantyPeriod && ticket.warrantyPeriod !== 'بدون ضمان' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-[10px] font-bold">
                              <ShieldCheck className="w-3 h-3" />
                              {ticket.warrantyPeriod}
                            </span>
                          )}

                          {ticket.photos && ticket.photos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setActivePhotoPreview(ticket.photos!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 text-[10px] font-bold hover:underline"
                            >
                              <Camera className="w-3 h-3" />
                              {ticket.photos.length} صور
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Financials: Total, Deposit, Remaining */}
                      <td className="px-5 py-4">
                        <div className="space-y-0.5">
                          <div className="font-bold text-foreground text-sm font-mono">
                            الإجمالي: {ticket.expectedCost} {currencySymbol}
                          </div>
                          <div className="text-xs text-emerald-600 dark:text-emerald-400 font-mono">
                            المدفوع: {ticket.depositAmount || 0} {currencySymbol}
                          </div>
                          <div>
                            {rem > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 font-mono font-bold text-xs">
                                المتبقي: {rem} {currencySymbol}
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 font-bold text-[11px]">
                                مدفوع بالكامل ✓
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="space-y-2">
                          {getStatusBadge(ticket.status)}
                          <select
                            value={ticket.status}
                            onChange={(e) => onUpdateStatus(ticket.id, e.target.value as RepairStatus)}
                            className="block w-full text-xs bg-muted border border-border rounded-lg px-2 py-1 text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                          >
                            {allStatuses.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Sticker Print Button */}
                          <button
                            onClick={() => onPrintSticker(ticket)}
                            title="طباعة ملصق الجهاز (Sticker 50x30mm)"
                            className="p-2 rounded-xl bg-primary/10 text-primary hover:bg-primary/20 transition-all flex items-center gap-1 text-xs font-bold"
                          >
                            <Tag className="w-4 h-4" />
                            <span className="hidden xl:inline">ملصق</span>
                          </button>

                          {/* WhatsApp Notification */}
                          <button
                            onClick={() => onSendWhatsApp(ticket)}
                            title="إرسال إشعار واتساب"
                            className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 transition-all flex items-center gap-1 text-xs font-bold"
                          >
                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
                            </svg>
                            <span className="hidden xl:inline">واتساب</span>
                          </button>

                          {/* Print Receipt */}
                          <button
                            onClick={() => onPrintReceipt(ticket)}
                            title="طباعة إيصال استلام"
                            className="p-2 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-all flex items-center gap-1 text-xs font-bold"
                          >
                            <Printer className="w-4 h-4" />
                            <span className="hidden xl:inline">إيصال</span>
                          </button>

                          {/* Edit button */}
                          <button
                            onClick={() => onSelectTicket(ticket)}
                            title="تعديل"
                            className="p-2 rounded-xl bg-muted text-foreground hover:bg-muted/80 transition-all"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {/* Delete button */}
                          <button
                            onClick={() => {
                              if (confirm(`هل أنت متأكد من حذف التذكرة ${ticket.ticketNumber}؟`)) {
                                onDeleteTicket(ticket.id);
                              }
                            }}
                            title="حذف"
                            className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Photo Gallery Modal */}
      {activePhotoPreview && (
        <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-card w-full max-w-2xl rounded-3xl p-6 border border-border space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Camera className="w-5 h-5 text-primary" />
                صور توثيق الجهاز عند الاستلام ({activePhotoPreview.length})
              </h3>
              <button
                onClick={() => setActivePhotoPreview(null)}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {activePhotoPreview.map((src, i) => (
                <div key={i} className="rounded-xl overflow-hidden border border-border aspect-square bg-muted">
                  <img src={src} alt={`توثيق ${i + 1}`} className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
