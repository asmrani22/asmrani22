import React from 'react';
import { RepairItem, ShopSettings } from '@/types/repair';
import { X, Printer, Wrench, CheckCircle2, XCircle } from 'lucide-react';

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
  if (!isOpen || !ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  const cond = ticket.conditionChecklist;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden my-8 print:shadow-none print:m-0 print:max-w-none">
        {/* Modal Header Actions (hidden when printing) */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-slate-700" />
            <h3 className="font-bold text-slate-800">معاينة وطباعة إيصال استلام الصيانة</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-medium hover:bg-slate-800 transition-all shadow-sm"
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
            <div className="inline-flex w-10 h-10 rounded-xl bg-slate-900 text-white items-center justify-center mb-1">
              <Wrench className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">{shopSettings.shopName}</h1>
            <p className="text-xs text-slate-600">{shopSettings.shopAddress}</p>
            <p className="text-xs text-slate-600 font-mono" dir="ltr">هاتف: {shopSettings.shopPhone}</p>
            {shopSettings.taxNumber && (
              <p className="text-[11px] text-slate-500">الرقم الضريبي: {shopSettings.taxNumber}</p>
            )}
          </div>

          {/* Receipt Title & Ticket Number */}
          <div className="flex items-center justify-between bg-slate-100 p-3.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-[11px] text-slate-500 block font-bold">رقم تذكرة الصيانة</span>
              <span className="text-lg font-extrabold text-slate-900 font-mono">{ticket.ticketNumber}</span>
            </div>
            <div className="text-left">
              <span className="text-[11px] text-slate-500 block font-bold">تاريخ الاستلام</span>
              <span className="text-xs font-semibold text-slate-800 font-mono">
                {new Date(ticket.createdAt).toLocaleString('ar-SA')}
              </span>
            </div>
          </div>

          {/* Customer & Device Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold block">بيانات العميل:</span>
              <div className="font-bold text-slate-900 text-sm">{ticket.customerName}</div>
              <div className="text-slate-600 font-mono" dir="ltr">{ticket.customerPhone}</div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500 font-bold block">بيانات الجهاز:</span>
              <div className="font-bold text-slate-900 text-sm">{ticket.deviceBrand} {ticket.deviceModel}</div>
              <div className="text-slate-600">الشحن: {ticket.batteryLevel || 'غير محدد'} {ticket.imei ? `| IMEI: ${ticket.imei}` : ''}</div>
            </div>
          </div>

          {/* Fault & Notes */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs">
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

          {/* Financial Summary */}
          <div className="bg-slate-900 text-white p-3.5 rounded-xl flex items-center justify-between">
            <span className="text-xs font-medium">التكلفة المتوقعة للإصلاح</span>
            <span className="text-lg font-extrabold font-mono">{ticket.expectedCost} ر.س</span>
          </div>

          {/* Warranty & Receipt Notes */}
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
