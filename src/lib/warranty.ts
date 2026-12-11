import { WarrantyPeriod } from '@/types/repair';

export function calculateWarrantyExpiry(baseDate: string | Date = new Date(), period?: WarrantyPeriod): string | undefined {
  if (!period || period === 'بدون ضمان') return undefined;

  const d = new Date(baseDate);
  if (isNaN(d.getTime())) return undefined;

  let daysToAdd = 0;
  switch (period) {
    case '7 أيام': daysToAdd = 7; break;
    case '14 يوماً': daysToAdd = 14; break;
    case '30 يوماً': daysToAdd = 30; break;
    case '60 يوماً': daysToAdd = 60; break;
    case '90 يوماً': daysToAdd = 90; break;
    default: return undefined;
  }

  d.setDate(d.getDate() + daysToAdd);
  return d.toISOString().split('T')[0];
}
