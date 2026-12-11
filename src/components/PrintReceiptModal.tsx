import React from 'react';
import { RepairItem, ShopSettings } from '@/types/repair';
import { X, Printer, Wrench } from 'lucide-react';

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

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white text-slate-900 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden my-8 print:shadow-none print:m-0 print:max-w-none">
        {/* Modal Header Actions (hidden when printing) */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-slate-700" />
            <h3 className="font-bold text-slate-800">معاينة إيصال استلام الصيانة</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-xs font-medium hover:opacity-90 transition-all shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة الإيصال الآن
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
        <div className="p-8 space-y-6 text-right font-sans" id="printable-receipt">
          {/* Shop Header */}
          <div className="text-center border-b border-slate-200 pb-6 space-y-1.5">
            <div className="inline-flex w-12 h-12 rounded-2xl bg-slate-900 text-white items-center justify-center mb-1">
              <Wrench className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">{shopSettings.shopName}</h1>
            <p className="text-xs text-slate-600">{shopSettings.shopAddress}</p>
            <p className="text-xs text-slate-600" dir="ltr">هاتف: {shopSettings.shopPhone}</p>
            {shopSettings.taxNumber && (
              <p className="text-[11px] text-slate-500">الرقم الضريبي: {shopSettings.taxNumber}</p>
            )}
          </div>

          {/* Receipt Title & Meta */}
          <div className="flex items-center justify-between bg-slate-100 p-3.5 rounded-xl border border-slate-200">
            <div>
              <span className="text-xs text-slate-500 block">رقم تذكرة الصيانة</span>
              <span className="text-base font-extrabold text-slate-900">{ticket.ticketNumber}</span>
            </div>
            <div className="text-left">
              <span className="text-xs text-slate-500 block">تاريخ الاستلام</span>
              <span className="text-xs font-semibold text-slate-800">
                {new Date(ticket.createdAt).toLocaleString('ar-SA')}
              </span>
            </div>
          </div>

          {/* Customer Info */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">بيانات العميل</h4>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-slate-500 text-xs block">اسم العميل</span>
                <span className="font-bold text-slate-900">{ticket.customerName}</span>
              </div>
              <div>
                <span className="text-slate-500 text-xs block">رقم الهاتف</span>
                <span className="font-bold text-slate-900" dir="ltr">{ticket.customerPhone}</span>
              </div>
            </div>
          </div>

          {/* Device & Fault Info */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">تفاصيل الجهاز والعطل</h4>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 text-xs block">ماركة وموديل الهاتف</span>
                  <span className="font-bold text-slate-900">{ticket.deviceBrand} {ticket.deviceModel}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">حالة الجهاز الحالية</span>
                  <span className="font-bold text-slate-900">{ticket.status}</span>
                </div>
              </div>
              <div>
                <span className="text-slate-500 text-xs block">وصف العطل</span>
                <p className="font-medium text-slate-800 mt-0.5">{ticket.faultDescription}</p>
              </div>
              {ticket.technicianNotes && (
                <div>
                  <span className="text-slate-500 text-xs block">ملاحظات الفني</span>
                  <p className="font-medium text-amber-700 mt-0.5">{ticket.technicianNotes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Financial Summary */}
          <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between">
            <span className="text-sm font-medium">التكلفة الإجمالية المتوقعة للإصلاح</span>
            <span className="text-xl font-extrabold">{ticket.expectedCost} ر.س</span>
          </div>

          {/* Terms & Note */}
          <div className="text-center border-t border-slate-200 pt-4 space-y-2">
            <p className="text-[11px] text-slate-600 leading-relaxed">{shopSettings.receiptNote}</p>
            <div className="flex justify-between items-center pt-8 text-xs text-slate-500">
              <span>توقيع الفني / الاستقبال: ........................</span>
              <span>توقيع العميل: ........................</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
