export type RepairStatus = 
  | 'قيد الفحص'
  | 'جاري الإصلاح'
  | 'بانتظار قطعة غيار'
  | 'جاهز للتسليم'
  | 'تم التسليم'
  | 'مرفوض/لا يصلح';

export type WarrantyPeriod = 
  | 'بدون ضمان'
  | '7 أيام'
  | '14 يوماً'
  | '30 يوماً'
  | '60 يوماً'
  | '90 يوماً';

export interface DeviceCondition {
  screenIntact: boolean; // الشاشة سليمة
  chargingWorks: boolean; // الشحن يعمل
  camerasWork: boolean; // الكاميرات تعمل
  audioWorks: boolean; // السماعات والمايك
  deviceTurnsOn: boolean; // الجهاز يعمل (ليس فاصل باور)
  hasScratchesOrDents: boolean; // يوجد كسر أو خدوش
  hasSimCard: boolean; // شريحة SIM موجودة
  hasMemoryCard: boolean; // كارت ميموري موجود
}

export interface RepairItem {
  id: string;
  ticketNumber: string;
  customerName: string;
  customerPhone: string;
  deviceBrand: string;
  deviceModel: string;
  faultDescription: string;
  expectedCost: number;
  sparePartsCost: number;
  technicianNotes: string;
  status: RepairStatus;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
  batteryLevel?: string; // نسبة الشحن عند الاستلام
  imei?: string; // السيريال / IMEI
  conditionChecklist?: DeviceCondition;
  // NEW REQUIREMENTS:
  depositAmount: number; // المبلغ المدفوع مقدماً (عربون)
  remainingAmount: number; // المبلغ المتبقي (التكلفة الإجمالية - العربون)
  devicePasscode?: string; // رمز القفل
  photos?: string[]; // صور الجهاز عند الاستلام (حتى 3 صور)
  warrantyPeriod?: WarrantyPeriod; // مدة الضمان
  warrantyExpiryDate?: string; // تاريخ انتهاء الضمان
  technicianId?: string; // الفني المسؤول
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  purchaseAmount: number; // إجمالي فواتير الشراء
  paidAmount: number; // إجمالي الدفعات المسددة
  remainingAmount: number; // purchaseAmount - paidAmount
}

export interface Technician {
  id: string;
  name: string;
  commissionPercent: number; // نسبة العمولة (مثلاً 20 = 20%)
}

export interface InventoryItem {
  id: string;
  partName: string;
  category: string;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  minStock: number;
}

export interface ExpenseItem {
  id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
}

export interface ShopSettings {
  shopName: string;
  shopPhone: string;
  shopAddress: string;
  taxNumber?: string;
  receiptNote: string;
  // Country / language / theme customization
  countryId?: string; // e.g. 'SA', 'EG', 'SD'
  language?: 'ar' | 'en';
  themePreset?: string; // preset id from theme.ts
  customBackground?: string; // hex color, e.g. #0f172a
  customAccent?: string; // hex color for primary accent
  weatherCity?: string; // optional manual city name for live weather, e.g. 'الرياض'
}
