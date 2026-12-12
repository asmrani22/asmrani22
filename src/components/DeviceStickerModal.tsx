import React from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, ShopSettings } from '@/types/repair';
import { X, Printer, Tag, Lock, Smartphone, User, Calendar } from 'lucide-react';

interface DeviceStickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: RepairItem | null;
  shopSettings: ShopSettings;
}

export default function DeviceStickerModal({
  isOpen,
  onClose,
  ticket,
  shopSettings,
}: DeviceStickerModalProps) {
  const { currencySymbol } = useAppSettings();
  if (!isOpen || !ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  const intakeDate = new Date(ticket.createdAt).toLocaleDateString('ar-SA');
  const passcode = ticket.devicePasscode || 'بدون رمز';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-muted/40 print:hidden">
          <div className="flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            <h3 className="font-bold text-foreground text-sm">طباعة ملصق الجهاز (Sticker 50x30mm)</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة الملصق
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sticker Preview / Print Container */}
        <div className="p-8 flex flex-col items-center justify-center bg-muted/20">
          <p className="text-xs text-muted-foreground mb-4 print:hidden">
            معاينة الملصق الحراري الملائم لطابعات الباركود والملصقات (50mm × 30mm):
          </p>

          {/* Actual Sticker Box */}
          <div
            id="printable-sticker"
            className="w-[300px] h-[190px] bg-white text-slate-900 border-2 border-dashed border-slate-300 rounded-lg p-3 flex flex-col justify-between shadow-md print:border-none print:shadow-none print:m-0 print:w-[50mm] print:h-[30mm] print:p-1 font-sans text-right select-none"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-300 pb-1">
              <span className="font-bold text-[10px] text-slate-800 truncate max-w-[170px]">{shopSettings.shopName}</span>
              <span className="text-[9px] font-mono text-slate-500">{intakeDate}</span>
            </div>

            {/* Ticket & Barcode */}
            <div className="my-1 flex items-center justify-between">
              <div>
                <span className="text-[9px] text-slate-500 block leading-none">رقم التذكرة</span>
                <span className="text-lg font-black font-mono tracking-tight text-slate-950 leading-tight">
                  {ticket.ticketNumber}
                </span>
              </div>
              {/* Simulated barcode */}
              <div className="flex flex-col items-end">
                <div className="flex gap-[2px] h-6 items-end">
                  <div className="w-[2px] h-full bg-black"></div>
                  <div className="w-[1px] h-full bg-black"></div>
                  <div className="w-[3px] h-full bg-black"></div>
                  <div className="w-[1px] h-full bg-black"></div>
                  <div className="w-[2px] h-full bg-black"></div>
                  <div className="w-[4px] h-full bg-black"></div>
                  <div className="w-[1px] h-full bg-black"></div>
                  <div className="w-[2px] h-full bg-black"></div>
                  <div className="w-[1px] h-full bg-black"></div>
                  <div className="w-[3px] h-full bg-black"></div>
                  <div className="w-[1px] h-full bg-black"></div>
                  <div className="w-[2px] h-full bg-black"></div>
                  <div className="w-[1px] h-full bg-black"></div>
                  <div className="w-[3px] h-full bg-black"></div>
                </div>
                <span className="text-[8px] font-mono text-slate-500">{ticket.ticketNumber}</span>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-1 text-[10px] bg-slate-100 p-1.5 rounded border border-slate-200">
              <div className="truncate">
                <span className="text-slate-500 text-[9px] block">العميل:</span>
                <span className="font-bold text-slate-900 truncate block">{ticket.customerName}</span>
              </div>
              <div className="truncate">
                <span className="text-slate-500 text-[9px] block">الجهاز:</span>
                <span className="font-bold text-slate-900 truncate block">{ticket.deviceBrand} {ticket.deviceModel}</span>
              </div>
              <div className="col-span-2 flex items-center justify-between border-t border-slate-200 pt-1 mt-0.5">
                <div className="flex items-center gap-1 font-bold text-slate-900">
                  <span className="text-slate-600 font-normal">رمز القفل:</span>
                  <span className="bg-slate-200 px-1 rounded font-mono text-[10px]">{passcode}</span>
                </div>
                {ticket.remainingAmount > 0 ? (
                  <span className="text-[9px] font-bold text-rose-700">متبقي: {ticket.remainingAmount} {currencySymbol}</span>
                ) : (
                  <span className="text-[9px] font-bold text-emerald-700">مدفوع بالكامل</span>
                )}
              </div>
            </div>

            {/* Footer note */}
            <div className="text-[8px] text-slate-500 text-center pt-0.5 border-t border-slate-200 font-mono">
              هاتف: {shopSettings.shopPhone}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-border flex justify-end gap-2 bg-muted/40 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium border border-border text-muted-foreground hover:bg-muted"
          >
            إغلاق
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-primary text-primary-foreground px-5 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-sm"
          >
            <Printer className="w-4 h-4" />
            طباعة ملصق
          </button>
        </div>
      </div>
    </div>
  );
}
