import React from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import {
  Smartphone,
  Phone,
  User,
  Tag,
  Camera,
  MessageSquare,
  Printer,
  ShieldCheck,
  Wrench,
  UserCheck,
} from 'lucide-react';
import { RepairItem, RepairStatus, Technician } from '@/types/repair';

interface SplitDetailsPaneProps {
  tickets: RepairItem[];
  selectedTicketId: string | null;
  onSelectTicket: (id: string) => void;
  onUpdateStatus: (ticketId: string, status: RepairStatus) => void;
  onSendWhatsApp: (ticket: RepairItem) => void;
  onPrintReceipt: (ticket: RepairItem) => void;
  technicians?: Technician[];
}

const allStatuses: RepairStatus[] = [
  'قيد الفحص',
  'جاري الإصلاح',
  'بانتظار قطعة غيار',
  'جاهز للتسليم',
  'تم التسليم',
  'مرفوض/لا يصلح',
];

export default function SplitDetailsPane({
  tickets,
  selectedTicketId,
  onSelectTicket,
  onUpdateStatus,
  onSendWhatsApp,
  onPrintReceipt,
  technicians,
}: SplitDetailsPaneProps) {
  const { currencySymbol, t } = useAppSettings();
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || tickets[0] || null;
  const technicianName = selectedTicket?.technicianId
    ? technicians?.find((t) => t.id === selectedTicket.technicianId)?.name || t('split.unassigned')
    : t('split.unassigned');

  return (
    <div className="bg-card rounded-3xl border border-border shadow-xs p-5 space-y-5 h-full overflow-y-auto">
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shadow-primary/20">
          <Smartphone className="w-5 h-5" />
        </div>
        <h3 className="font-extrabold text-lg text-foreground">{t('split.title')}</h3>
      </div>

      {tickets.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t('split.noTickets')}</p>
      ) : (
        <>
          {/* Ticket selector */}
          <div>
            <label className="text-xs font-bold text-muted-foreground block mb-1.5">{t('split.chooseTicket')}</label>
            <select
              value={selectedTicket?.id || ''}
              onChange={(e) => onSelectTicket(e.target.value)}
              className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
            >
              {tickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.ticketNumber} — {t.customerName}
                </option>
              ))}
            </select>
          </div>

          {selectedTicket && (
            <>
              {/* Ticket details */}
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Tag className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-extrabold text-foreground">{selectedTicket.ticketNumber}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-foreground">{selectedTicket.customerName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-muted-foreground" dir="ltr">{selectedTicket.customerPhone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-foreground">{selectedTicket.deviceBrand} {selectedTicket.deviceModel}</span>
                </div>
                <div className="flex items-start gap-2">
                  <Wrench className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="text-muted-foreground">{selectedTicket.faultDescription}</span>
                </div>
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-foreground">{t('split.technician')}: {technicianName}</span>
                </div>
              </div>

              {/* Status change */}
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1.5">{t('split.changeStatus')}</label>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => onUpdateStatus(selectedTicket.id, e.target.value as RepairStatus)}
                  className="w-full px-3 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
                >
                  {allStatuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Device photos */}
              {selectedTicket.photos && selectedTicket.photos.length > 0 && (
                <div>
                  <label className="text-xs font-bold text-muted-foreground block mb-1.5 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5" />
                    {t('split.devicePhotos')} ({selectedTicket.photos.length})
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {selectedTicket.photos.map((src, i) => (
                      <div key={i} className="rounded-xl overflow-hidden border border-border aspect-square bg-muted">
                        <img src={src} alt={`توثيق ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Financial info */}
              <div className="bg-muted/40 rounded-2xl p-4 space-y-1 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('split.total')}</span>
                  <span className="font-bold text-foreground font-mono">{selectedTicket.expectedCost} {currencySymbol}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('split.depositPaid')}</span>
                  <span className="font-bold text-foreground font-mono">{selectedTicket.depositAmount || 0} {currencySymbol}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t('split.remainingAmt')}</span>
                  <span className="font-bold text-foreground font-mono">
                    {selectedTicket.remainingAmount !== undefined ? selectedTicket.remainingAmount : Math.max(0, selectedTicket.expectedCost - (selectedTicket.depositAmount || 0))} {currencySymbol}
                  </span>
                </div>
              </div>

              {/* Warranty info */}
              {selectedTicket.warrantyPeriod && selectedTicket.warrantyPeriod !== 'بدون ضمان' && (
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                    الضمان: {selectedTicket.warrantyPeriod}
                    {selectedTicket.warrantyExpiryDate ? ` — ينتهي ${selectedTicket.warrantyExpiryDate.split('T')[0]}` : ''}
                  </span>
                </div>
              )}

              {/* Quick actions */}
              <div className="space-y-2 pt-1">
                <button
                  onClick={() => onSendWhatsApp(selectedTicket)}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 px-4 py-2.5 rounded-2xl font-bold text-sm transition-all"
                >
                  <MessageSquare className="w-4 h-4" />
                  {t('split.sendWhatsApp')}
                </button>
                <button
                  onClick={() => onPrintReceipt(selectedTicket)}
                  className="w-full flex items-center justify-center gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 px-4 py-2.5 rounded-2xl font-bold text-sm transition-all"
                >
                  <Printer className="w-4 h-4" />
                  {t('split.printReceipt')}
                </button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
