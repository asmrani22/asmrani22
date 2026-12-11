import React, { useState, useEffect } from 'react';
import { RepairItem, ShopSettings } from '@/types/repair';
import { Search, Smartphone, CheckCircle2, Clock, Wrench, ArrowRight, ShieldCheck, Phone } from 'lucide-react';

interface TrackingTabProps {
  tickets: RepairItem[];
  shopSettings: ShopSettings;
  initialQuery?: string;
}

export default function TrackingTab({ tickets, shopSettings, initialQuery = '' }: TrackingTabProps) {
  const [query, setQuery] = useState(initialQuery);
  const [searched, setSearched] = useState(false);
  const [foundTickets, setFoundTickets] = useState<RepairItem[]>([]);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      handleSearch(initialQuery);
    }
  }, [initialQuery]);

  const handleSearch = (searchVal?: string) => {
    const q = (searchVal !== undefined ? searchVal : query).trim().toLowerCase();
    if (!q) return;

    const matches = tickets.filter(t => 
      t.ticketNumber.toLowerCase() === q || 
      t.customerPhone.replace(/[^0-9]/g, '').includes(q.replace(/[^0-9]/g, ''))
    );
    setFoundTickets(matches);
    setSearched(true);
  };

  const steps = [
    'قيد الفحص',
    'جاري الإصلاح',
    'بانتظار قطعة غيار',
    'جاهز للتسليم',
    'تم التسليم',
  ];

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
        <div className="inline-flex w-14 h-14 rounded-2xl bg-primary text-primary-foreground items-center justify-center shadow-md mb-2">
          <Smartphone className="w-7 h-7" />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-foreground">تتبع حالة جهازك في الصيانة 🔍</h2>
        <p className="text-muted-foreground text-sm max-w-md mx-auto">
          أدخل رقم التذكرة (مثال: REP-1001) أو رقم هاتفك للاستعلام عن حالة جهازك بكل سهولة وشفافية.
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-card rounded-2xl p-4 border border-border shadow-md flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input
            type="text"
            placeholder="أدخل رقم التذكرة أو رقم الجوال..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="w-full pl-4 pr-12 py-3 bg-background border border-input rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-ring font-mono"
          />
        </div>
        <button
          onClick={() => handleSearch()}
          className="bg-primary text-primary-foreground px-6 py-3 rounded-xl font-bold text-sm shadow-sm hover:opacity-90 transition-all"
        >
          استعلام
        </button>
      </div>

      {/* Results Section */}
      {searched && (
        <div className="space-y-6">
          {foundTickets.length === 0 ? (
            <div className="bg-card rounded-2xl p-10 border border-border text-center space-y-3">
              <Wrench className="w-12 h-12 text-muted-foreground/40 mx-auto" />
              <h3 className="font-bold text-lg text-foreground">لم يتم العثور على أجهزة مطابقة</h3>
              <p className="text-xs text-muted-foreground">تأكد من كتابة رقم التذكرة بشكل صحيح (مثل REP-1001) أو رقم الهاتف المسجل.</p>
            </div>
          ) : (
            foundTickets.map((ticket) => {
              const currentStep = getStepIndex(ticket.status);
              return (
                <div key={ticket.id} className="bg-card rounded-2xl p-6 border border-border shadow-md space-y-6">
                  {/* Header info */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border pb-4 gap-3">
                    <div>
                      <span className="text-xs font-semibold text-primary block">رقم التذكرة: {ticket.ticketNumber}</span>
                      <h3 className="text-xl font-bold text-foreground">{ticket.deviceBrand} {ticket.deviceModel}</h3>
                    </div>
                    <div className="px-3 py-1.5 rounded-full text-xs font-bold bg-primary/10 text-primary">
                      الحالة: {ticket.status}
                    </div>
                  </div>

                  {/* Customer & Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-muted/30 p-4 rounded-xl">
                    <div>
                      <span className="text-muted-foreground text-xs block">اسم العميل</span>
                      <span className="font-bold text-foreground">{ticket.customerName}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground text-xs block">التكلفة المتوقعة للإصلاح</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{ticket.expectedCost} ر.س</span>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-muted-foreground text-xs block">وصف العطل</span>
                      <p className="font-medium text-foreground mt-0.5">{ticket.faultDescription}</p>
                    </div>
                  </div>

                  {/* Visual Stepper / Timeline */}
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">مراحل سير الصيانة</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center text-xs">
                      <div className={`p-3 rounded-xl border ${currentStep >= 0 ? 'bg-primary/10 border-primary text-primary font-bold' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        1. قيد الفحص
                      </div>
                      <div className={`p-3 rounded-xl border ${currentStep >= 1 ? 'bg-primary/10 border-primary text-primary font-bold' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        2. جاري الإصلاح
                      </div>
                      <div className={`p-3 rounded-xl border ${ticket.status === 'بانتظار قطعة غيار' ? 'bg-purple-100 border-purple-300 text-purple-800 font-bold' : currentStep >= 2 ? 'bg-primary/10 border-primary text-primary' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        3. قطع الغيار
                      </div>
                      <div className={`p-3 rounded-xl border ${currentStep >= 3 ? 'bg-emerald-100 border-emerald-300 text-emerald-800 font-bold' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        4. جاهز للتسليم
                      </div>
                      <div className={`p-3 rounded-xl border ${currentStep >= 4 ? 'bg-slate-900 text-white font-bold' : 'bg-muted/40 border-border text-muted-foreground'}`}>
                        5. تم التسليم
                      </div>
                    </div>
                  </div>

                  {/* Shop Contact Footer */}
                  <div className="border-t border-border pt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-2">
                    <span>مركز الصيانة: <strong className="text-foreground">{shopSettings.shopName}</strong></span>
                    <span dir="ltr">هاتف: {shopSettings.shopPhone}</span>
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
