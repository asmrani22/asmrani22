export type RepairStatus = 
  | 'قيد الفحص'
  | 'جاري الإصلاح'
  | 'بانتظار قطعة غيار'
  | 'جاهز للتسليم'
  | 'تم التسليم'
  | 'مرفوض/لا يصلح';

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
}
