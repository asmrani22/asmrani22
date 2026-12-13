import React, { useState, useEffect } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, ShopSettings } from '@/types/repair';
import { Search, Smartphone, CheckCircle2, Clock, Wrench, ArrowRight, ShieldCheck, Phone, DollarSign, Camera, RotateCcw, Loader2 } from 'lucide-react';

export interface PublicShopInfo {
  shopName?: string;
  shopPhone?: string;
  shopAddress?: string;
  countryId?: string;
}

interface TrackingTabProps {
  tickets: RepairItem[];
  shopSettings: ShopSettings;
  initialQuery?: string;
  /** When provided (public tracking), search Supabase instead of the local tickets array. */
  onSearchTicket?: (query: string) => Promise<{ tickets: RepairItem[] } & PublicShopInfo>;
  onFoundShopInfo?: (info: PublicShopInfo) => void;
}

export default function TrackingTab({ tickets, shopSettings, initialQuery = '', onSearchTicket, onFoundShopInfo }: TrackingTabProps) {
  const { currencySymbol, t } = useAppSettings();
  const [query, setQuery] = useState(initialQuery);
  const [searched, setSearched] = useState(false);
  const [foundTickets, setFoundTickets] = useState<RepairItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void handleSearch(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleSearch = async (searchVal?: string) => {
    const raw = (searchVal !== undefined ? searchVal : query).trim().toLowerCase();
    if (!raw) return;

    // Remove '#' if entered by user
    const q = raw.replace(/^#/, '');

    if (onSearchTicket) {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await onSearchTicket(q);
        setFoundTickets(res.tickets);
        setSearched(true);
        if (res.tickets.length > 0) {
          onFoundShopInfo?.({
            shopName: res.shopName,
            shopPhone: res.shopPhone,
            shopAddress: res.shopAddress,
            countryId: res.countryId,
          });
        }
      } catch (err) {
        console.error(err);
        setFoundTickets([]);
        setSearched(true);
        setSearchError('تعذّر الاتصال بقاعدة البيانات أثناء البحث. تحقق من اتصالك بالإنترنت وحاول مجدداً.');
      } finally {
        setSearching(false);
      }
      return;
    }

    const matches = tickets.filter(t => {
      const matchTicket = t.ticketNumber.toLowerCase().includes(q) || t.ticketNumber.toLowerCase().replace(/[^0-9]/g, '') === q;
      const matchPhone = t.customerPhone.replace(/[^0-9]/g, '').includes(q.replace(/[^0-9]/g, ''));
      const matchImei = t.imei && t.imei.toLowerCase().includes(q);
      return matchTicket || matchPhone || matchImei;
    });

    setFoundTickets(matches);
    setSearched(true);
  };

  const handleSearchAnother = () => {
    setQuery('');
    setSearched(false);
    setFoundTickets([]);
    document.getElementById('tracking-code-input')?.focus();
  };

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'قيد الفحص': return 0;
      case 'جاري الإصلاح': return 1;
      case 'بانتظار قطعة غيار': return 1;
      case 'جاهز للتسليم': return 3;
      case 'تم التسليم': return 4;
      default: return 0;
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-16">
      <div className="text-center space-y-2">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-primary text-primary-foreground items-center justify-center shadow-lg shadow-primary/25 mb-2">
          <Smartphone className="w-7 h-7" />
        </div>
        <h2 className="text-3xl font-black tracking-tight text-foreground">{t('tracking.title')}</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          أدخل رقم التذكرة (مثل REP-1001) أو رقم هاتفك للاستعلام عن جهازك ومعرفة موعد الاستلام والمبلغ المتبقي.
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-card rounded-3xl p-4 border border-border shadow-lg flex gap-3">
        <div className="relative flex-1">
          <label className="block text-xs font-bold text-muted-foreground mb-1.5">{t('tracking.codeLabel')}</label>
          <Search className="absolute right-4 top-11 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            id="tracking-code-input"
            type="text"
            placeholder={t('tracking.placeholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleSearch()}
            className="w-full pl-4 pr-12 py-3 bg-background border border-input rounded-2xl text-base focus:outline-none focus:ring-2 focus:ring-ring font-mono"
          />
        </div>
        <button
          onClick={() => void handleSearch()}
          disabled={searching}
          className="bg-primary text-primary-foreground px-8 py-3 rounded-2xl font-bold text-sm shadow-md shadow-primary/25 hover:opacity-95 transition-all active:scale-95 self-end whitespace-nowrap disabled:opacity-60 disabled:pointer-events-none flex items-center gap-2"
        >
          {searching && <Loader2 className="w-4 h-4 animate-spin" />}
          {searching ? 'جارٍ البحث…' : t('tracking.searchBtn')}
        </button>
      </div>

      {searchError && (
        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 rounded-2xl p-4 text-xs font-semibold text-center">
          {searchError}
        </div>
      )}

      {/* Results Section */}
      {searched && (
        <div className="space-y-6">
          <div className="flex">
            <button
              type="button"
              onClick={handleSearchAnother}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card text-xs font-bold text-primary hover:bg-muted transition-all shadow-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t('tracking.searchAnother')}
            </button>
          </div>
          {foundTickets.length === 0 ? (
            <div className="bg-card rounded-3xl p-10 border border-border text-center space-y-3 shadow-sm">
              <Wrench className="w-12 h-12 text-muted-foreground/40 mx-auto" />
              <h3 className="font-bold text-lg text-foreground">لم يتم العثور على أجهزة مطابقة</h3>
              <p className="text-xs text-muted-foreground">تأكد من كتابة رقم التذكرة بشكل صحيح (مثل REP-1001) أو رقم الهاتف المسجل.</p>
            </div>
          ) : (
            foundTickets.map((ticket) => {
              const currentStep = getStepIndex(ticket.status);
              const deposit = ticket.depositAmount || 0;
              const remaining = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - deposit);

              return (
                <div key={ticket.id} className="bg-card rounded-3xl p-6 sm:p-8 border border-border shadow-xl space-y-6">
                  {/* Header info */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border pb-4 gap-3">
                    <div>
                      <span className="text-xs font-bold text-primary block font-mono">رقم التذكرة: {ticket.ticketNumber}</span>
                      <h3 className="text-2xl font-black text-foreground mt-0.5">{ticket.deviceBrand} {ticket.deviceModel}</h3>
                    </div>
                    <div className="px-4 py-2 rounded-2xl text-xs font-black bg-primary/10 text-primary border border-primary/20">
                      الحالة: {ticket.status}
                    </div>
                  </div>

                  {/* Customer & Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-muted/40 p-5 rounded-2xl">
                    <div>
                      <span className="text-muted-foreground text-xs block font-medium">اسم العميل</span>
                      <span className="font-bold text-foreground">{ticket.customerName}</span>
                    </div>

                    <div>
                      <span className="text-muted-foreground text-xs block font-medium">وصف العطل المسجل</span>
                      <p className="font-semibold text-foreground mt-0.5">{ticket.faultDescription}</p>
                    </div>

                    {/* Financial details for customer */}
                    <div className="sm:col-span-2 pt-2 border-t border-border grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground text-[11px] block">الإجمالي المتوقع</span>
                        <span className="font-extrabold text-foreground font-mono">{ticket.expectedCost} {currencySymbol}</span>
                      </div>
                      <div className="p-2.5 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground text-[11px] block">المدفوع (عربون)</span>
                        <span className="font-extrabold text-emerald-600 font-mono">{deposit} {currencySymbol}</span>
                      </div>
                      <div className="p-2.5 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground text-[11px] block">المتبقي للدفع</span>
                        <span className={`font-extrabold font-mono ${remaining > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'}`}>
                          {remaining} {currencySymbol}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Visual Stepper / Timeline */}
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">مراحل سير الصيانة</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                      <div className={`p-3 rounded-2xl border ${currentStep >= 0 ? 'bg-primary text-primary-foreground font-bold shadow-xs' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        1. قيد الفحص
                      </div>
                      <div className={`p-3 rounded-2xl border ${currentStep >= 1 ? 'bg-primary text-primary-foreground font-bold shadow-xs' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        2. جاري الإصلاح
                      </div>
                      <div className={`p-3 rounded-2xl border ${ticket.status === 'بانتظار قطعة غيار' ? 'bg-purple-100 border-purple-300 text-purple-800 font-bold' : currentStep >= 2 ? 'bg-primary text-primary-foreground font-bold' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        3. قطع الغيار
                      </div>
                      <div className={`p-3 rounded-2xl border ${currentStep >= 3 ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        4. جاهز للتسليم
                      </div>
                      <div className={`p-3 rounded-2xl border ${currentStep >= 4 ? 'bg-slate-900 text-white font-bold' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        5. تم التسليم
                      </div>
                    </div>
                  </div>

                  {/* Warranty Info if Available */}
                  {ticket.warrantyPeriod && ticket.warrantyPeriod !== 'بدون ضمان' && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                      <span className="font-bold flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" />
                        الضمان المعتمد: {ticket.warrantyPeriod}
                      </span>
                      {ticket.warrantyExpiryDate && (
                        <span>يسري حتى: <strong className="font-mono">{ticket.warrantyExpiryDate}</strong></span>
                      )}
                    </div>
                  )}

                  {/* Intake Photos if Available */}
                  {ticket.photos && ticket.photos.length > 0 && (
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                        <Camera className="w-4 h-4 text-primary" />
                        صور توثيق الجهاز المسجلة عند الاستلام:
                      </span>
                      <div className="flex gap-2">
                        {ticket.photos.map((src, i) => (
                          <div key={i} className="w-20 h-20 rounded-xl overflow-hidden border border-border bg-muted">
                            <img src={src} alt="توثيق الجهاز" className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Shop Contact Footer */}
                  <div className="border-t border-border pt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2">
                    <span>مركز الصيانة: <strong className="text-foreground">{shopSettings.shopName}</strong></span>
                    <span dir="ltr" className="font-mono">هاتف: {shopSettings.shopPhone}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
