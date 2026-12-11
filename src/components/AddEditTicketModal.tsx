import React, { useState, useEffect } from 'react';
import { RepairItem, RepairStatus, DeviceCondition } from '@/types/repair';
import { X, Smartphone, User, Phone, Wrench, CheckSquare, BatteryCharging, ShieldAlert } from 'lucide-react';

interface AddEditTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (ticketData: Omit<RepairItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  ticketToEdit?: RepairItem | null;
  nextTicketNumber: string;
}

const defaultCondition: DeviceCondition = {
  screenIntact: true,
  chargingWorks: true,
  camerasWork: true,
  audioWorks: true,
  deviceTurnsOn: true,
  hasScratchesOrDents: false,
  hasSimCard: false,
  hasMemoryCard: false,
};

export default function AddEditTicketModal({
  isOpen,
  onClose,
  onSave,
  ticketToEdit,
  nextTicketNumber,
}: AddEditTicketModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+966');
  const [deviceBrand, setDeviceBrand] = useState('Apple');
  const [deviceModel, setDeviceModel] = useState('');
  const [faultDescription, setFaultDescription] = useState('');
  const [expectedCost, setExpectedCost] = useState<number>(300);
  const [sparePartsCost, setSparePartsCost] = useState<number>(100);
  const [technicianNotes, setTechnicianNotes] = useState('');
  const [status, setStatus] = useState<RepairStatus>('قيد الفحص');
  const [batteryLevel, setBatteryLevel] = useState('50%');
  const [imei, setImei] = useState('');
  const [condition, setCondition] = useState<DeviceCondition>(defaultCondition);

  useEffect(() => {
    if (ticketToEdit) {
      setCustomerName(ticketToEdit.customerName);
      setCustomerPhone(ticketToEdit.customerPhone);
      setDeviceBrand(ticketToEdit.deviceBrand);
      setDeviceModel(ticketToEdit.deviceModel);
      setFaultDescription(ticketToEdit.faultDescription);
      setExpectedCost(ticketToEdit.expectedCost);
      setSparePartsCost(ticketToEdit.sparePartsCost);
      setTechnicianNotes(ticketToEdit.technicianNotes);
      setStatus(ticketToEdit.status);
      setBatteryLevel(ticketToEdit.batteryLevel || '50%');
      setImei(ticketToEdit.imei || '');
      setCondition(ticketToEdit.conditionChecklist || defaultCondition);
    } else {
      setCustomerName('');
      setCustomerPhone('+966 ');
      setDeviceBrand('Apple');
      setDeviceModel('');
      setFaultDescription('');
      setExpectedCost(300);
      setSparePartsCost(100);
      setTechnicianNotes('');
      setStatus('قيد الفحص');
      setBatteryLevel('50%');
      setImei('');
      setCondition(defaultCondition);
    }
  }, [ticketToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: ticketToEdit ? ticketToEdit.id : undefined,
      ticketNumber: ticketToEdit ? ticketToEdit.ticketNumber : nextTicketNumber,
      customerName,
      customerPhone,
      deviceBrand,
      deviceModel,
      faultDescription,
      expectedCost: Number(expectedCost),
      sparePartsCost: Number(sparePartsCost),
      technicianNotes,
      status,
      batteryLevel,
      imei,
      conditionChecklist: condition,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card w-full max-w-3xl rounded-2xl border border-border shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-5 border-b border-border bg-muted/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-foreground">
                {ticketToEdit ? `تعديل التذكرة (${ticketToEdit.ticketNumber})` : `إضافة تذكرة صيانة جديدة (${nextTicketNumber})`}
              </h3>
              <p className="text-xs text-muted-foreground">أدخل بيانات العميل، حالة الجهاز وقت الاستلام، والعطل</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Customer & Device Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">اسم العميل الكريم *</label>
              <div className="relative">
                <User className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  required
                  placeholder="مثال: أحمد العتيبي"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">رقم الهاتف (واتساب) *</label>
              <div className="relative">
                <Phone className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  required
                  placeholder="+966500000000"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">ماركة الهاتف *</label>
              <select
                value={deviceBrand}
                onChange={(e) => setDeviceBrand(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="Apple">Apple (أيفون)</option>
                <option value="Samsung">Samsung (سامسونج)</option>
                <option value="Xiaomi">Xiaomi (شاومي)</option>
                <option value="Huawei">Huawei (هواوي)</option>
                <option value="Oppo">Oppo (أوبو)</option>
                <option value="Realme">Realme (ريلمي)</option>
                <option value="Vivo">Vivo (فيفو)</option>
                <option value="Other">أخرى</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">موديل الهاتف *</label>
              <div className="relative">
                <Smartphone className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  required
                  placeholder="مثال: iPhone 14 Pro Max"
                  value={deviceModel}
                  onChange={(e) => setDeviceModel(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">نسبة البطارية / الشحن عند الاستلام</label>
              <div className="relative">
                <BatteryCharging className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="مثال: 75% أو فاصل باور"
                  value={batteryLevel}
                  onChange={(e) => setBatteryLevel(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">الرقم التسلسلي / IMEI (اختياري)</label>
              <input
                type="text"
                placeholder="مثال: 356984120356981"
                value={imei}
                onChange={(e) => setImei(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                dir="ltr"
              />
            </div>
          </div>

          {/* Device Condition Checklist Section */}
          <div className="bg-muted/40 p-4 rounded-2xl border border-border space-y-3">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-primary" />
              قائمة فحص الاستلام السريع (حالة الجهاز وقت الدخول)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.screenIntact}
                  onChange={(e) => setCondition({ ...condition, screenIntact: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الشاشة سليمة</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.chargingWorks}
                  onChange={(e) => setCondition({ ...condition, chargingWorks: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الشحن يعمل</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.camerasWork}
                  onChange={(e) => setCondition({ ...condition, camerasWork: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الكاميرات تعمل</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.audioWorks}
                  onChange={(e) => setCondition({ ...condition, audioWorks: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>السماعات والمايك</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.deviceTurnsOn}
                  onChange={(e) => setCondition({ ...condition, deviceTurnsOn: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الجهاز يعمل (باور)</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.hasScratchesOrDents}
                  onChange={(e) => setCondition({ ...condition, hasScratchesOrDents: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>يوجد كسر/خدوش</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.hasSimCard}
                  onChange={(e) => setCondition({ ...condition, hasSimCard: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>مع شريحة SIM</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50">
                <input
                  type="checkbox"
                  checked={condition.hasMemoryCard}
                  onChange={(e) => setCondition({ ...condition, hasMemoryCard: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>مع كارت ميموري</span>
              </label>
            </div>
          </div>

          {/* Costs & Fault Info */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">التكلفة المتوقعة (ر.س) *</label>
              <input
                type="number"
                min="0"
                required
                value={expectedCost}
                onChange={(e) => setExpectedCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">تكلفة قطع الغيار المقدرة (ر.س)</label>
              <input
                type="number"
                min="0"
                required
                value={sparePartsCost}
                onChange={(e) => setSparePartsCost(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {ticketToEdit && (
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">حالة التذكرة</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as RepairStatus)}
                  className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="قيد الفحص">قيد الفحص</option>
                  <option value="جاري الإصلاح">جاري الإصلاح</option>
                  <option value="بانتظار قطعة غيار">بانتظار قطعة غيار</option>
                  <option value="جاهز للتسليم">جاهز للتسليم</option>
                  <option value="تم التسليم">تم التسليم</option>
                  <option value="مرفوض/لا يصلح">مرفوض/لا يصلح</option>
                </select>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">وصف العطل بالتفصيل *</label>
              <textarea
                required
                rows={2}
                placeholder="مثال: كسر في الشاشة الخارجية وتوقف اللمس جزئياً..."
                value={faultDescription}
                onChange={(e) => setFaultDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">ملاحظات الفني (رمز القفل، الحالات الخاصة، إلخ)</label>
              <textarea
                rows={2}
                placeholder="مثال: رمز القفل 1234..."
                value={technicianNotes}
                onChange={(e) => setTechnicianNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl text-sm border border-border text-muted-foreground hover:bg-muted transition-all"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl text-sm bg-primary text-primary-foreground font-medium hover:opacity-90 transition-all shadow-sm"
            >
              {ticketToEdit ? 'حفظ التعديلات' : 'إصدار تذكرة الصيانة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
