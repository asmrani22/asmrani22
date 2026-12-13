import type {
  ExpenseItem,
  InventoryItem,
  RepairItem,
  ShopSettings,
  Supplier,
  Technician,
} from '@/types/repair';

/**
 * Data export helpers (client-side only — no database changes needed).
 *
 * CSV files are generated with a UTF-8 BOM (\uFEFF) prefix and CRLF line
 * endings so Arabic text renders correctly when opened in Excel on
 * desktop or mobile.
 */

const pad2 = (n: number) => String(n).padStart(2, '0');

function dateStamp(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function timeStamp(d: Date = new Date()): string {
  return `${dateStamp(d)}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
}

function formatCsvDate(value?: string): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return `${dateStamp(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = typeof value === 'number' ? String(value) : String(value);
  // Guard against Excel formula injection from free-text fields.
  if (/^[=+\-@\t\r]/.test(text) && !/^\+?\d[\d\s-]*$/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\n\r]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function rowsToCsv(rows: unknown[][]): string {
  const body = rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  // UTF-8 BOM so Excel detects the encoding and shows Arabic correctly.
  return `\uFEFF${body}\r\n`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadCsv(csv: string, filename: string) {
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), filename);
}

function remainingOf(ticket: RepairItem): number {
  if (typeof ticket.remainingAmount === 'number') return ticket.remainingAmount;
  return Math.max(0, (ticket.expectedCost || 0) - (ticket.depositAmount || 0));
}

function technicianNameFor(ticket: RepairItem, technicians: Technician[]): string {
  if (!ticket.technicianId) return 'غير محدد';
  return technicians.find((t) => t.id === ticket.technicianId)?.name || 'غير محدد';
}

const TICKET_HEADERS = [
  'رقم التذكرة',
  'اسم العميل',
  'رقم هاتف العميل',
  'ماركة الجهاز',
  'موديل الجهاز',
  'IMEI / السيريال',
  'وصف العطل',
  'الحالة',
  'الفني المسؤول',
  'الإجمالي المتوقع',
  'العربون (المدفوع مقدماً)',
  'المتبقي',
  'تكلفة قطع الغيار',
  'ملاحظات الفني',
  'الضمان',
  'تاريخ انتهاء الضمان',
  'عدد صور التوثيق',
  'تاريخ الإنشاء',
  'آخر تحديث',
  'تاريخ التسليم',
];

function ticketRow(ticket: RepairItem, technicians: Technician[]): unknown[] {
  return [
    ticket.ticketNumber,
    ticket.customerName,
    ticket.customerPhone,
    ticket.deviceBrand,
    ticket.deviceModel,
    ticket.imei || '',
    ticket.faultDescription,
    ticket.status,
    technicianNameFor(ticket, technicians),
    ticket.expectedCost || 0,
    ticket.depositAmount || 0,
    remainingOf(ticket),
    ticket.sparePartsCost || 0,
    ticket.technicianNotes || '',
    ticket.warrantyPeriod || '',
    formatCsvDate(ticket.warrantyExpiryDate),
    ticket.photos?.length || 0,
    formatCsvDate(ticket.createdAt),
    formatCsvDate(ticket.updatedAt),
    formatCsvDate(ticket.deliveredAt),
  ];
}

export interface TicketsCsvOptions {
  technicians?: Technician[];
  currencySymbol?: string;
}

/** Exports the given (already filtered/displayed) tickets to an Arabic CSV file. */
export function exportTicketsToCsv(tickets: RepairItem[], options: TicketsCsvOptions = {}): number {
  const technicians = options.technicians || [];
  const rows: unknown[][] = [TICKET_HEADERS, ...tickets.map((t) => ticketRow(t, technicians))];

  const totalExpected = tickets.reduce((s, t) => s + (t.expectedCost || 0), 0);
  const totalPaid = tickets.reduce((s, t) => s + (t.depositAmount || 0), 0);
  const totalRemaining = tickets.reduce((s, t) => s + remainingOf(t), 0);
  const totalParts = tickets.reduce((s, t) => s + (t.sparePartsCost || 0), 0);

  rows.push([]);
  rows.push(['ملخص المُصدَّر', 'القيمة']);
  rows.push(['عدد التذاكر', tickets.length]);
  rows.push([`إجمالي المبالغ المتوقعة${options.currencySymbol ? ` (${options.currencySymbol})` : ''}`, totalExpected]);
  rows.push([`إجمالي المدفوع (العربون)${options.currencySymbol ? ` (${options.currencySymbol})` : ''}`, totalPaid]);
  rows.push([`إجمالي المتبقي${options.currencySymbol ? ` (${options.currencySymbol})` : ''}`, totalRemaining]);
  rows.push([`إجمالي تكلفة قطع الغيار${options.currencySymbol ? ` (${options.currencySymbol})` : ''}`, totalParts]);
  rows.push(['تاريخ التصدير', formatCsvDate(new Date().toISOString())]);

  downloadCsv(rowsToCsv(rows), `repair-tickets-${timeStamp()}.csv`);
  return tickets.length;
}

export interface MonthlyReportCsvData {
  shopName?: string;
  monthLabel: string;
  year: number;
  monthTickets: RepairItem[];
  monthExpenses: ExpenseItem[];
  technicianRows: {
    name: string;
    commissionPercent: number;
    devicesCount: number;
    totalRevenue: number;
    commission: number;
  }[];
  totalRevenue: number;
  totalSpareParts: number;
  totalExpenses: number;
  netProfit: number;
  currencySymbol?: string;
}

/** Exports the monthly report (summary + delivered tickets + expenses + technicians) to CSV. */
export function exportMonthlyReportCsv(data: MonthlyReportCsvData): number {
  const cur = data.currencySymbol ? ` (${data.currencySymbol})` : '';
  const rows: unknown[][] = [
    [`تقرير ورشة ${data.shopName || ''} — ${data.monthLabel} ${data.year}`],
    ['تاريخ إصدار التقرير', formatCsvDate(new Date().toISOString())],
    [],
    ['الملخص المالي'],
    ['البند', `القيمة${cur}`],
    ['إجمالي الإيرادات (الأجهزة المُسلّمة)', data.totalRevenue],
    ['تكلفة قطع الغيار', data.totalSpareParts],
    ['مصروفات الورشة', data.totalExpenses],
    ['صافي الربح', data.netProfit],
    ['عدد الأجهزة المُسلّمة', data.monthTickets.length],
    [],
    ['تفاصيل التذاكر المُسلّمة خلال الشهر'],
    ['رقم التذكرة', 'العميل', 'رقم الهاتف', 'الجهاز', 'الحالة', `الإيراد${cur}`, `تكلفة القطع${cur}`, `الربح الصافي${cur}`, 'تاريخ التسليم'],
    ...data.monthTickets.map((t) => [
      t.ticketNumber,
      t.customerName,
      t.customerPhone,
      `${t.deviceBrand} ${t.deviceModel}`.trim(),
      t.status,
      t.expectedCost || 0,
      t.sparePartsCost || 0,
      (t.expectedCost || 0) - (t.sparePartsCost || 0),
      formatCsvDate(t.deliveredAt || t.updatedAt || t.createdAt),
    ]),
    [],
    ['مصروفات الشهر'],
    ['التاريخ', 'البند', 'التصنيف', `المبلغ${cur}`],
    ...data.monthExpenses.map((e) => [formatCsvDate(e.date), e.title, e.category, e.amount || 0]),
    [],
    ['تقرير الفنيين'],
    ['اسم الفني', 'نسبة العمولة (%)', 'عدد الأجهزة', `إجمالي الإيرادات المرتبطة${cur}`, `العمولة المستحقة${cur}`],
    ...data.technicianRows.map((r) => [r.name, r.commissionPercent, r.devicesCount, r.totalRevenue, r.commission]),
  ];

  downloadCsv(rowsToCsv(rows), `monthly-report-${timeStamp()}.csv`);
  return data.monthTickets.length;
}

export interface WorkshopCustomerSummary {
  name: string;
  phone: string;
  ticketsCount: number;
  totalExpected: number;
  totalPaid: number;
  totalRemaining: number;
  lastTicketAt: string;
}

/** Derives the unique customer list from repair tickets (grouped by phone, then name). */
export function deriveWorkshopCustomers(tickets: RepairItem[]): WorkshopCustomerSummary[] {
  const byKey = new Map<string, WorkshopCustomerSummary>();
  for (const ticket of tickets) {
    const phoneKey = (ticket.customerPhone || '').replace(/[^\d]/g, '');
    const key = phoneKey || `name:${ticket.customerName.trim().toLowerCase()}`;
    const existing = byKey.get(key);
    if (existing) {
      existing.ticketsCount += 1;
      existing.totalExpected += ticket.expectedCost || 0;
      existing.totalPaid += ticket.depositAmount || 0;
      existing.totalRemaining += remainingOf(ticket);
      if (!existing.name && ticket.customerName) existing.name = ticket.customerName;
      if (!existing.phone && ticket.customerPhone) existing.phone = ticket.customerPhone;
      if (new Date(ticket.createdAt).getTime() > new Date(existing.lastTicketAt || 0).getTime()) {
        existing.lastTicketAt = ticket.createdAt;
      }
    } else {
      byKey.set(key, {
        name: ticket.customerName || '',
        phone: ticket.customerPhone || '',
        ticketsCount: 1,
        totalExpected: ticket.expectedCost || 0,
        totalPaid: ticket.depositAmount || 0,
        totalRemaining: remainingOf(ticket),
        lastTicketAt: ticket.createdAt || '',
      });
    }
  }
  return Array.from(byKey.values()).sort(
    (a, b) => b.ticketsCount - a.ticketsCount || a.name.localeCompare(b.name, 'ar')
  );
}

export interface FullBackupData {
  shopSettings: ShopSettings;
  tickets: RepairItem[];
  inventory: InventoryItem[];
  expenses: ExpenseItem[];
  suppliers?: Supplier[];
  technicians?: Technician[];
}

/**
 * Downloads a complete workshop backup as a JSON file: all repair tickets,
 * the derived customer list, inventory, expenses, suppliers, technicians
 * and shop settings.
 */
export function downloadFullWorkshopBackup(data: FullBackupData): number {
  const customers = deriveWorkshopCustomers(data.tickets);
  const backup = {
    backupType: 'workshop-manager-full-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    shopSettings: data.shopSettings,
    tickets: data.tickets,
    customers,
    inventory: data.inventory,
    expenses: data.expenses,
    suppliers: data.suppliers || [],
    technicians: data.technicians || [],
    summary: {
      ticketsCount: data.tickets.length,
      customersCount: customers.length,
      inventoryCount: data.inventory.length,
      expensesCount: data.expenses.length,
      suppliersCount: (data.suppliers || []).length,
      techniciansCount: (data.technicians || []).length,
    },
  };

  downloadBlob(
    new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8;' }),
    `workshop-manager-backup-${timeStamp()}.json`
  );
  return data.tickets.length;
}
