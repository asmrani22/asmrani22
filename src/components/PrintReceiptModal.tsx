import React from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, ShopSettings } from '@/types/repair';
import { X, Printer, Wrench, ShieldCheck, KeyRound, Camera } from 'lucide-react';

interface PrintReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: RepairItem | null;
  shopSettings: ShopSettings;
}

export default function PrintReceiptModal({
  isOpen,
  onClose,
  ticket,
  shopSettings,
}: PrintReceiptModalProps) {
  const { currencySymbol } = useAppSettings();
  if (!isOpen || !ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  const cond = ticket.conditionChecklist;
  const rem = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - (ticket.depositAmount || 0));

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden my-8 print:shadow-none print:m-0 print:max-w-none">
        {/* Modal Header Actions (hidden when printing) */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-slate-700" />
            <h3 className="font-bold text-slate-800">معاينة وطباعة إيصال استلام الصيانة</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة الإيصال
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-300 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Receipt Printable Content */}
        <div className="p-8 space-y-5 text-right font-sans text-sm" id="printable-receipt">
          {/* Shop Header */}
          <div className="text-center border-b border-slate-200 pb-5 space-y-1">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-slate-900 text-white items-center justify-center mb-1 shadow-md">
              <Wrench className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-black text-slate-900">{shopSettings.shopName}</h1>
            <p className="text-xs text-slate-600">{shopSettings.shopAddress}</p>
            <p className="text-xs text-slate-600 font-mono" dir="ltr">هاتف: {shopSettings.shopPhone}</p>
            {shopSettings.taxNumber && (
              <p className="text-[11px] text-slate-500 font-mono">الرقم الضريبي: {shopSettings.taxNumber}</p>
            )}
          </div>

          {/* Receipt Title & Ticket Number */}
          <div className="flex items-center justify-between bg-slate-100 p-4 rounded-2xl border border-slate-200">
            <div>
              <span className="text-[11px] text-slate-500 block font-bold">رقم تذكرة الصيانة</span>
              <span className="text-xl font-black text-slate-950 font-mono">{ticket.ticketNumber}</span>
            </div>
            <div className="text-left">
              <span className="text-[11px] text-slate-500 block font-bold">تاريخ الاستلام</span>
              <span className="text-xs font-bold text-slate-800 font-mono">
                {new Date(ticket.createdAt).toLocaleString('ar-SA')}
              </span>
            </div>
          </div>

          {/* Customer & Device Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold block">بيانات العميل:</span>
              <div className="font-extrabold text-slate-900 text-sm">{ticket.customerName}</div>
              <div className="text-slate-600 font-mono" dir="ltr">{ticket.customerPhone}</div>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold block">بيانات الجهاز:</span>
              <div className="font-extrabold text-slate-900 text-sm">{ticket.deviceBrand} {ticket.deviceModel}</div>
              <div className="text-slate-600 flex flex-wrap gap-2 pt-0.5">
                <span>الشحن: {ticket.batteryLevel || 'غير محدد'}</span>
                {ticket.devicePasscode && <span>رمز القفل: <strong className="font-mono">{ticket.devicePasscode}</strong></span>}
                {ticket.imei && <span className="font-mono">IMEI: {ticket.imei}</span>}
              </div>
            </div>
          </div>

          {/* Fault & Notes */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div>
              <span className="text-slate-500 font-bold block">وصف العطل المُبلغ:</span>
              <p className="font-medium text-slate-900 mt-0.5">{ticket.faultDescription}</p>
            </div>
            {ticket.technicianNotes && (
              <div className="border-t border-slate-200 pt-2">
                <span className="text-slate-500 font-bold block">ملاحظات الفني:</span>
                <p className="font-medium text-amber-800 mt-0.5">{ticket.technicianNotes}</p>
              </div>
            )}
          </div>

          {/* Condition Checklist Summary */}
          {cond && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase">حالة الجهاز وقت الاستلام:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                <div className={`p-2 rounded-lg border flex items-center justify-between ${cond.screenIntact ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                  <span>الشاشة:</span>
                  <span className="font-bold">{cond.screenIntact ? 'سليمة' : 'مكسورة'}</span>
                </div>
                <div className={`p-2 rounded-lg border flex items-center justify-between ${cond.chargingWorks ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                  <span>الشحن:</span>
                  <span className="font-bold">{cond.chargingWorks ? 'يعمل' : 'لا يشحن'}</span>
                </div>
                <div className={`p-2 rounded-lg border flex items-center justify-between ${cond.camerasWork ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                  <span>الكاميرات:</span>
                  <span className="font-bold">{cond.camerasWork ? 'تعمل' : 'تالفة'}</span>
                </div>
                <div className={`p-2 rounded-lg border flex items-center justify-between ${cond.deviceTurnsOn ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
                  <span>الباور:</span>
                  <span className="font-bold">{cond.deviceTurnsOn ? 'يعمل' : 'فاصل'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Intake Photos Thumbnails if present */}
          {ticket.photos && ticket.photos.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" />
                توثيق صور الجهاز عند الاستلام:
              </span>
              <div className="flex gap-2">
                {ticket.photos.map((src, idx) => (
                  <div key={idx} className="w-20 h-16 rounded-lg overflow-hidden border border-slate-300 bg-slate-100">
                    <img src={src} alt="توثيق" className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Financial Breakdown (Total, Deposit, Remaining) */}
          <div className="bg-slate-900 text-white p-4 rounded-2xl space-y-2">
            <div className="flex justify-between items-center text-xs text-slate-300">
              <span>التكلفة الإجمالية المتوقعة للإصلاح:</span>
              <span className="font-bold font-mono text-white text-sm">{ticket.expectedCost} {currencySymbol}</span>
            </div>
            <div className="flex justify-between items-center text-xs text-emerald-400">
              <span>المبلغ المدفوع مقدماً (عربون):</span>
              <span className="font-bold font-mono text-sm">{ticket.depositAmount || 0} {currencySymbol}</span>
            </div>
            <div className="border-t border-slate-800 pt-2 flex justify-between items-center">
              <span className="text-xs font-bold text-amber-400">المبلغ المتبقي المستحق عند التسليم:</span>
              <span className="text-xl font-black font-mono text-amber-400">{rem} {currencySymbol}</span>
            </div>
          </div>

          {/* Warranty Terms */}
          {ticket.warrantyPeriod && (
            <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-700 font-bold flex items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                الضمان الممنوح على الصيانة:
              </span>
              <span className="font-bold text-slate-900">
                {ticket.warrantyPeriod} {ticket.warrantyExpiryDate ? `(ينتهي في ${ticket.warrantyExpiryDate})` : ''}
              </span>
            </div>
          )}

          {/* Terms & Note */}
          <div className="text-center border-t border-slate-200 pt-3 space-y-2">
            <p className="text-[10px] text-slate-600 leading-relaxed font-medium">{shopSettings.receiptNote}</p>
            <div className="flex justify-between items-center pt-6 text-[11px] text-slate-500 font-bold">
              <span>توقيع الاستقبال: ........................</span>
              <span>توقيع العميل: ........................</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
