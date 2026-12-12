import React, { useState, useEffect } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, ShopSettings } from '@/types/repair';
import { X, Send } from 'lucide-react';
import { normalizePhoneForWhatsApp } from '@/lib/countries';

interface WhatsAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  ticket: RepairItem | null;
  shopSettings: ShopSettings;
}

export default function WhatsAppModal({
  isOpen,
  onClose,
  ticket,
  shopSettings,
}: WhatsAppModalProps) {
  const { currencySymbol } = useAppSettings();
  const [messageType, setMessageType] = useState<'intake' | 'ready'>('ready');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!ticket) return;
    const trackingUrl = typeof window !== 'undefined' ? `${window.location.origin}/track?track=${ticket.ticketNumber}` : `/track?track=${ticket.ticketNumber}`;
    const deposit = ticket.depositAmount || 0;
    const remaining = ticket.remainingAmount !== undefined ? ticket.remainingAmount : Math.max(0, ticket.expectedCost - deposit);

    if (messageType === 'intake') {
      setMessage(`مرحباً بك أ/ ${ticket.customerName} 📱\nنؤكد لك استلام جهازك (${ticket.deviceBrand} ${ticket.deviceModel}) في ${shopSettings.shopName}.\nرقم التذكرة: ${ticket.ticketNumber}\nالعطل المبلغ: ${ticket.faultDescription}\nالتكلفة المتوقعة: ${ticket.expectedCost} ${currencySymbol}\nالمبلغ المدفوع (عربون): ${deposit} ${currencySymbol}\nالمبلغ المتبقي: ${remaining} ${currencySymbol}\n\nيمكنك تتبع حالة صيانة جهازك مباشرة عبر الرابط:\n${trackingUrl}\n\nشكراً لثقتكم بنا! 🛠️`);
    } else {
      let financialLine = `التكلفة الإجمالية: ${ticket.expectedCost} ${currencySymbol}`;
      if (deposit > 0) {
        financialLine += `\nالمدفوع مقدماً: ${deposit} ${currencySymbol}\nالمبلغ المتبقي المطلوب دفعه: ${remaining} ${currencySymbol}`;
      } else {
        financialLine += `\nالمبلغ المطلوب دفعه: ${ticket.expectedCost} ${currencySymbol}`;
      }

      if (remaining === 0) {
        financialLine = `التكلفة الإجمالية: ${ticket.expectedCost} ${currencySymbol} (تم السداد بالكامل مقدماً)`;
      }

      const warrantyLine = ticket.warrantyPeriod && ticket.warrantyPeriod !== 'بدون ضمان' 
        ? `\nمدة الضمان: ${ticket.warrantyPeriod}${ticket.warrantyExpiryDate ? ` (حتى ${ticket.warrantyExpiryDate})` : ''}` 
        : '';

      setMessage(`مرحباً بك أ/ ${ticket.customerName} 📱\nيسعدنا إبلاغك بأن هاتفك (${ticket.deviceBrand} ${ticket.deviceModel}) المرتبط بالتذكرة رقم (${ticket.ticketNumber}) قد أصبح (جاهز للاستلام).\n\n${financialLine}${warrantyLine}\n\nننتظر زيارتكم لاستلام الجهاز في:\n${shopSettings.shopAddress}\nهاتف: ${shopSettings.shopPhone}\nرابط التتبع: ${trackingUrl}\nشكراً لثقتكم بنا! ⭐`);
    }
  }, [ticket, messageType, shopSettings]);

  if (!isOpen || !ticket) return null;

  const cleanPhone = normalizePhoneForWhatsApp(ticket.customerPhone, shopSettings.countryId);

  const handleSend = () => {
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${cleanPhone}?text=${encoded}`;
    window.open(url, '_blank');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card w-full max-w-lg rounded-3xl border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-border bg-emerald-50 dark:bg-emerald-950/30">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
              </svg>
            </div>
            <div>
              <h3 className="font-bold text-lg text-foreground">إرسال إشعار واتساب للعميل</h3>
              <p className="text-xs text-muted-foreground">رقم الهاتف: <span dir="ltr" className="font-mono">{ticket.customerPhone}</span> <span className="text-emerald-600 dark:text-emerald-400 font-semibold" dir="ltr">(+{cleanPhone})</span></p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMessageType('intake')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                messageType === 'intake'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              رسالة تأكيد استلام الجهاز
            </button>
            <button
              type="button"
              onClick={() => setMessageType('ready')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all ${
                messageType === 'ready'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              رسالة الجهاز جاهز للاستلام
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1.5">محتوى رسالة الواتساب الجاهزة (تتضمن المبالغ المالية والرابط المباشر)</label>
            <textarea
              rows={9}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3.5 bg-background border border-input rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed font-sans"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm border border-border text-muted-foreground hover:bg-muted transition-all"
            >
              إلغاء
            </button>
            <button
              onClick={handleSend}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm transition-all shadow-md shadow-emerald-600/25 active:scale-98"
            >
              <Send className="w-4 h-4" />
              فتح واتساب وإرسال الرسالة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
