import React, { useState, useEffect, useRef } from 'react';
import { useAppSettings } from '@/lib/AppSettingsContext';
import { RepairItem, RepairStatus, DeviceCondition, WarrantyPeriod, Technician } from '@/types/repair';
import { calculateWarrantyExpiry } from '@/lib/warranty';
import { 
  X, 
  Smartphone, 
  User, 
  Phone, 
  Wrench, 
  CheckSquare, 
  BatteryCharging, 
  Camera, 
  Trash2, 
  History, 
  ShieldCheck, 
  KeyRound, 
  DollarSign, 
  AlertCircle,
  Eye,
  BookUser
} from 'lucide-react';
import { toast } from 'sonner';

interface PickedContact {
  name?: string[] | null;
  tel?: string[] | null;
}

interface ContactsPickerApi {
  getProperties?: () => Promise<string[]>;
  select: (
    properties: string[],
    options?: { multiple?: boolean }
  ) => Promise<PickedContact[]>;
}

interface AddEditTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (ticketData: Omit<RepairItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  ticketToEdit?: RepairItem | null;
  nextTicketNumber: string;
  existingTickets?: RepairItem[];
  technicians?: Technician[];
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
  existingTickets = [],
  technicians = [],
}: AddEditTicketModalProps) {
  const { currencySymbol } = useAppSettings();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('+966');
  const [deviceBrand, setDeviceBrand] = useState('Apple');
  const [deviceModel, setDeviceModel] = useState('');
  const [devicePasscode, setDevicePasscode] = useState('');
  const [faultDescription, setFaultDescription] = useState('');
  const [expectedCost, setExpectedCost] = useState<number>(300);
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [sparePartsCost, setSparePartsCost] = useState<number>(100);
  const [technicianNotes, setTechnicianNotes] = useState('');
  const [status, setStatus] = useState<RepairStatus>('قيد الفحص');
  const [batteryLevel, setBatteryLevel] = useState('50%');
  const [imei, setImei] = useState('');
  const [warrantyPeriod, setWarrantyPeriod] = useState<WarrantyPeriod>('30 يوماً');
  const [condition, setCondition] = useState<DeviceCondition>(defaultCondition);
  const [photos, setPhotos] = useState<string[]>([]);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [technicianId, setTechnicianId] = useState<string>('');
  const [isPickingContact, setIsPickingContact] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto calculate remaining balance
  const remainingAmount = Math.max(0, expectedCost - depositAmount);

  useEffect(() => {
    if (ticketToEdit) {
      setCustomerName(ticketToEdit.customerName);
      setCustomerPhone(ticketToEdit.customerPhone);
      setDeviceBrand(ticketToEdit.deviceBrand);
      setDeviceModel(ticketToEdit.deviceModel);
      setDevicePasscode(ticketToEdit.devicePasscode || '');
      setFaultDescription(ticketToEdit.faultDescription);
      setExpectedCost(ticketToEdit.expectedCost);
      setDepositAmount(ticketToEdit.depositAmount || 0);
      setSparePartsCost(ticketToEdit.sparePartsCost);
      setTechnicianNotes(ticketToEdit.technicianNotes);
      setStatus(ticketToEdit.status);
      setBatteryLevel(ticketToEdit.batteryLevel || '50%');
      setImei(ticketToEdit.imei || '');
      setWarrantyPeriod(ticketToEdit.warrantyPeriod || '30 يوماً');
      setCondition(ticketToEdit.conditionChecklist || defaultCondition);
      setPhotos(ticketToEdit.photos || []);
      setTechnicianId(ticketToEdit.technicianId || '');
    } else {
      setCustomerName('');
      setCustomerPhone('+966 ');
      setDeviceBrand('Apple');
      setDeviceModel('');
      setDevicePasscode('');
      setFaultDescription('');
      setExpectedCost(300);
      setDepositAmount(0);
      setSparePartsCost(100);
      setTechnicianNotes('');
      setStatus('قيد الفحص');
      setBatteryLevel('50%');
      setImei('');
      setWarrantyPeriod('30 يوماً');
      setCondition(defaultCondition);
      setPhotos([]);
      setTechnicianId('');
    }
  }, [ticketToEdit, isOpen]);

  // Customer History Lookup (search by phone and IMEI)
  const previousCustomerRepairs = React.useMemo(() => {
    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 7) return [];
    return existingTickets.filter(t => 
      t.id !== ticketToEdit?.id && 
      t.customerPhone.replace(/[^0-9]/g, '').includes(cleanPhone.slice(-7))
    );
  }, [customerPhone, existingTickets, ticketToEdit]);

  const previousImeiRepairs = React.useMemo(() => {
    const cleanImei = imei.trim();
    if (cleanImei.length < 6) return [];
    return existingTickets.filter(t => 
      t.id !== ticketToEdit?.id && 
      t.imei && t.imei.toLowerCase() === cleanImei.toLowerCase()
    );
  }, [imei, existingTickets, ticketToEdit]);

  const handlePickCustomerFromContacts = async () => {
    if (isPickingContact) return;
    if (!('contacts' in navigator)) {
      toast.info('هذه الميزة مدعومة على متصفح كروم في الهواتف الذكية');
      return;
    }
    const contactsApi = (
      navigator as Navigator & { contacts?: ContactsPickerApi }
    ).contacts;
    if (!contactsApi?.select) {
      toast.info('هذه الميزة مدعومة على متصفح كروم في الهواتف الذكية');
      return;
    }
    setIsPickingContact(true);
    try {
      let properties: string[] = ['name', 'tel'];
      try {
        const supported = await contactsApi.getProperties?.();
        if (supported) {
          const filtered = supported.filter(
            (prop) => prop === 'name' || prop === 'tel'
          );
          if (filtered.length > 0) properties = filtered;
        }
      } catch {
        properties = ['name', 'tel'];
      }
      const picked = await contactsApi.select(properties, { multiple: false });
      const contact = picked?.[0];
      if (!contact) return;
      const pickedName = contact.name?.[0]?.trim() || '';
      const rawPhone = contact.tel?.[0] || '';
      const phoneWithoutSeparators = rawPhone.trim().replace(/[\s\-()]/g, '');
      const pickedPhone = phoneWithoutSeparators.startsWith('+')
        ? `+${phoneWithoutSeparators.slice(1).replace(/[^0-9]/g, '')}`
        : phoneWithoutSeparators.replace(/[^0-9]/g, '');
      if (pickedName) setCustomerName(pickedName);
      if (pickedPhone) setCustomerPhone(pickedPhone);
      if (pickedName || pickedPhone) {
        toast.success('تم استيراد بيانات العميل من جهات الاتصال بنجاح');
      } else {
        toast.info('لم يتم العثور على اسم أو رقم هاتف في جهة الاتصال المختارة');
      }
    } catch (error) {
      const errorName = (error as { name?: string } | null)?.name;
      if (errorName === 'AbortError') return;
      toast.error('تعذّر فتح جهات الاتصال، يرجى المحاولة مرة أخرى');
    } finally {
      setIsPickingContact(false);
    }
  };

  // Image upload and compression
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (photos.length + files.length > 3) {
      toast.error('الحد الأقصى لتوثيق صور الجهاز هو 3 صور فقط');
      return;
    }

    const compressedPhotos: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        const compressedBase64 = await compressImageFile(file);
        compressedPhotos.push(compressedBase64);
      } catch (err) {
        console.error('Error compressing image:', err);
      }
    }

    setPhotos(prev => [...prev, ...compressedPhotos].slice(0, 3));
    if (fileInputRef.current) fileInputRef.current.value = '';
    toast.success('تمت إضافة صورة توثيق الجهاز بنجاح');
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const warrantyExpiryDate = calculateWarrantyExpiry(new Date(), warrantyPeriod);

    onSave({
      id: ticketToEdit ? ticketToEdit.id : undefined,
      ticketNumber: ticketToEdit ? ticketToEdit.ticketNumber : nextTicketNumber,
      customerName,
      customerPhone,
      deviceBrand,
      deviceModel,
      devicePasscode,
      technicianId: technicianId || undefined,
      faultDescription,
      expectedCost: Number(expectedCost),
      depositAmount: Number(depositAmount),
      remainingAmount: Number(remainingAmount),
      sparePartsCost: Number(sparePartsCost),
      technicianNotes,
      status,
      batteryLevel,
      imei,
      warrantyPeriod,
      warrantyExpiryDate,
      conditionChecklist: condition,
      photos,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card w-full max-w-4xl rounded-3xl border border-border shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-muted/40">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg text-foreground">
                {ticketToEdit ? `تعديل التذكرة (${ticketToEdit.ticketNumber})` : `إضافة تذكرة صيانة جديدة (${nextTicketNumber})`}
              </h3>
              <p className="text-xs text-muted-foreground font-medium">تسجيل تفاصيل العميل، الفحص، العربون، وصور الجهاز</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {/* Customer & Device Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">اسم العميل الكريم *</label>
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
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">رقم الهاتف (واتساب) *</label>
              <div className="relative">
                <Phone className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  required
                  placeholder="+966500000000"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                  dir="ltr"
                />
              </div>
              <button
                type="button"
                onClick={handlePickCustomerFromContacts}
                disabled={isPickingContact}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2.5 text-xs font-bold text-primary transition-all hover:bg-primary/10 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <BookUser className="w-4 h-4 shrink-0" />
                اختيار من جهات الاتصال
              </button>
              <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
                للأرقام المحلية اكتب الرقم مباشرة، وللأرقام الدولية ابدأ بـ (+) مع مفتاح الدولة
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">رمز القفل / كلمة المرور</label>
              <div className="relative">
                <KeyRound className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="مثال: 1234 أو بدون رمز"
                  value={devicePasscode}
                  onChange={(e) => setDevicePasscode(e.target.value)}
                  className="w-full pl-4 pr-10 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">ماركة الهاتف *</label>
              <select
                value={deviceBrand}
                onChange={(e) => setDeviceBrand(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-medium"
              >
                <option value="Apple">Apple (أبل / أيفون)</option>
                <option value="Samsung">Samsung (سامسونج)</option>
                <option value="Xiaomi">Xiaomi (شاومي / بوكو)</option>
                <option value="Huawei">Huawei (هواوي / هونر)</option>
                <option value="Oppo">Oppo (أوبو)</option>
                <option value="Realme">Realme (ريلمي)</option>
                <option value="Vivo">Vivo (فيفو)</option>
                <option value="Infinix">Infinix (إنفينيكس)</option>
                <option value="Google">Google Pixel</option>
                <option value="Other">أخرى</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">موديل الهاتف *</label>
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
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">الرقم التسلسلي / IMEI (اختياري)</label>
              <input
                type="text"
                placeholder="مثال: 356984120356981"
                value={imei}
                onChange={(e) => setImei(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring font-mono"
                dir="ltr"
              />
            </div>

            {technicians.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5">الفني المسؤول</label>
                <select
                  value={technicianId}
                  onChange={(e) => setTechnicianId(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">اختر الفني (اختياري)</option>
                  {technicians.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Customer History Alert Banner */}
          {previousCustomerRepairs.length > 0 && (
            <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 rounded-2xl p-4 flex items-start gap-3 animate-in fade-in">
              <History className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-blue-900 dark:text-blue-200">
                  سجل العميل السابق: تم العثور على ({previousCustomerRepairs.length}) زيارات صيانة سابقة لهذا العميل!
                </h4>
                <p className="text-blue-700 dark:text-blue-300">
                  آخر صيانة: <strong>{previousCustomerRepairs[0].deviceBrand} {previousCustomerRepairs[0].deviceModel}</strong> ({previousCustomerRepairs[0].faultDescription}) - الحالة: <strong>{previousCustomerRepairs[0].status}</strong> بتاريخ {new Date(previousCustomerRepairs[0].createdAt).toLocaleDateString('ar-SA')}.
                </p>
              </div>
            </div>
          )}

          {/* IMEI History Alert Banner */}
          {previousImeiRepairs.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4 flex items-start gap-3 animate-in fade-in">
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div className="space-y-1 text-xs">
                <h4 className="font-bold text-amber-900 dark:text-amber-200">
                  تنبيه تطابق الجهاز: هذا الهاتف سبق صيانته في الورشة برقم التذكرة ({previousImeiRepairs[0].ticketNumber})!
                </h4>
                <p className="text-amber-700 dark:text-amber-300">
                  العطل السابق: {previousImeiRepairs[0].faultDescription} - الفني: {previousImeiRepairs[0].technicianNotes || 'بدون ملاحظات'}.
                </p>
              </div>
            </div>
          )}

          {/* Device Intake Checklist */}
          <div className="bg-muted/40 p-5 rounded-2xl border border-border space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-primary" />
                قائمة فحص الاستلام السريع (حالة الجهاز وقت الدخول)
              </h4>
              <div className="flex items-center gap-2 text-xs">
                <BatteryCharging className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">شحن البطارية:</span>
                <input
                  type="text"
                  placeholder="50%"
                  value={batteryLevel}
                  onChange={(e) => setBatteryLevel(e.target.value)}
                  className="w-20 px-2 py-1 bg-background border border-input rounded-lg text-xs text-center"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.screenIntact}
                  onChange={(e) => setCondition({ ...condition, screenIntact: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الشاشة سليمة</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.chargingWorks}
                  onChange={(e) => setCondition({ ...condition, chargingWorks: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الشحن يعمل</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.camerasWork}
                  onChange={(e) => setCondition({ ...condition, camerasWork: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الكاميرات تعمل</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.audioWorks}
                  onChange={(e) => setCondition({ ...condition, audioWorks: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>السماعات والمايك</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.deviceTurnsOn}
                  onChange={(e) => setCondition({ ...condition, deviceTurnsOn: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>الجهاز يعمل (باور)</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.hasScratchesOrDents}
                  onChange={(e) => setCondition({ ...condition, hasScratchesOrDents: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>يوجد كسر/خدوش</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
                <input
                  type="checkbox"
                  checked={condition.hasSimCard}
                  onChange={(e) => setCondition({ ...condition, hasSimCard: e.target.checked })}
                  className="rounded border-input text-primary focus:ring-ring"
                />
                <span>مع شريحة SIM</span>
              </label>

              <label className="flex items-center gap-2 bg-card p-2.5 rounded-xl border border-border cursor-pointer hover:bg-muted/50 transition-colors">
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

          {/* Photo Documentation Section */}
          <div className="bg-muted/40 p-5 rounded-2xl border border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
                  <Camera className="w-4 h-4 text-primary" />
                  توثيق صور الجهاز عند الاستلام ({photos.length}/3)
                </h4>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  التقاط أو رفع صور لتأكيد وجود الخدوش أو الكسور قبل البدء في الصيانة
                </p>
              </div>

              {photos.length < 3 && (
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                    id="photo-upload-input"
                  />
                  <label
                    htmlFor="photo-upload-input"
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-xs"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    إضافة صورة
                  </label>
                </div>
              )}
            </div>

            {/* Photos Preview Grid */}
            {photos.length > 0 ? (
              <div className="grid grid-cols-3 gap-3 pt-2">
                {photos.map((photo, index) => (
                  <div key={index} className="relative group rounded-xl overflow-hidden border border-border bg-card aspect-video flex items-center justify-center">
                    <img
                      src={photo}
                      alt={`توثيق ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewPhoto(photo)}
                        className="w-8 h-8 rounded-full bg-white/80 hover:bg-white text-slate-900 flex items-center justify-center transition-all"
                        title="تكبير الصورة"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center transition-all"
                        title="حذف الصورة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 border border-dashed border-border rounded-xl text-xs text-muted-foreground">
                لم يتم إرفاق صور بعد. يمكنك إضافة حتى 3 صور لحالة الجهاز الخارجية.
              </div>
            )}
          </div>

          {/* Financials & Deposit & Warranty */}
          <div className="bg-card p-5 rounded-2xl border border-border space-y-4">
            <h4 className="font-bold text-sm text-foreground flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-emerald-600" />
              البيانات المالية ونظام الدفع والضمان
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {/* Expected Total Cost */}
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">التكلفة الإجمالية ({currencySymbol}) *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={expectedCost}
                  onChange={(e) => setExpectedCost(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-bold font-mono"
                />
              </div>

              {/* Deposit Paid Amount */}
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">المدفوع مقدماً (عربون)</label>
                <input
                  type="number"
                  min="0"
                  max={expectedCost}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-bold font-mono text-emerald-600"
                />
              </div>

              {/* Auto Calculated Remaining Amount */}
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">المبلغ المتبقي عند التسليم</label>
                <div className={`w-full px-3.5 py-2.5 rounded-xl text-sm font-black font-mono border ${
                  remainingAmount > 0 ? 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-400' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600'
                }`}>
                  {remainingAmount} {currencySymbol} {remainingAmount === 0 && '(مدفوع بالكامل)'}
                </div>
              </div>

              {/* Spare parts cost */}
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">تكلفة قطع الغيار (داخلي)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={sparePartsCost}
                  onChange={(e) => setSparePartsCost(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium font-mono text-muted-foreground"
                />
              </div>
            </div>

            {/* Warranty & Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">مدة الضمان بعد الإصلاح</label>
                <select
                  value={warrantyPeriod}
                  onChange={(e) => setWarrantyPeriod(e.target.value as WarrantyPeriod)}
                  className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-medium"
                >
                  <option value="بدون ضمان">بدون ضمان</option>
                  <option value="7 أيام">7 أيام</option>
                  <option value="14 يوماً">14 يوماً</option>
                  <option value="30 يوماً">30 يوماً (شهر)</option>
                  <option value="60 يوماً">60 يوماً (شهران)</option>
                  <option value="90 يوماً">90 يوماً (3 أشهر)</option>
                </select>
              </div>

              {ticketToEdit ? (
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">حالة التذكرة</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RepairStatus)}
                    className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm font-bold"
                  >
                    <option value="قيد الفحص">قيد الفحص</option>
                    <option value="جاري الإصلاح">جاري الإصلاح</option>
                    <option value="بانتظار قطعة غيار">بانتظار قطعة غيار</option>
                    <option value="جاهز للتسليم">جاهز للتسليم</option>
                    <option value="تم التسليم">تم التسليم</option>
                    <option value="مرفوض/لا يصلح">مرفوض/لا يصلح</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-center gap-2 p-2.5 bg-muted/30 rounded-xl text-xs text-muted-foreground mt-4">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  <span>الضمان يبدأ احتسابه فور تسليم الجهاز للعميل</span>
                </div>
              )}
            </div>
          </div>

          {/* Fault description and Tech Notes */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">وصف العطل بالتفصيل *</label>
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
              <label className="block text-xs font-semibold text-muted-foreground mb-1">ملاحظات الفني (الفحص المبدئي، الحالات الخاصة، إلخ)</label>
              <textarea
                rows={2}
                placeholder="مثال: البوردة سليمة، تم الاتفاق مع العميل على تغيير شاشة أصلية..."
                value={technicianNotes}
                onChange={(e) => setTechnicianNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          {/* Actions */}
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
              className="px-7 py-3 rounded-2xl text-sm bg-primary text-primary-foreground font-bold hover:opacity-95 transition-all shadow-lg shadow-primary/25 active:scale-98"
            >
              {ticketToEdit ? 'حفظ التعديلات' : 'إصدار تذكرة الصيانة'}
            </button>
          </div>
        </form>
      </div>

      {/* Modal for Full-size Photo Preview */}
      {previewPhoto && (
        <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4">
          <div className="relative max-w-2xl max-h-[85vh]">
            <img
              src={previewPhoto}
              alt="معاينة الصورة"
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            />
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-900 flex items-center justify-center font-bold shadow-lg"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Client-side image compression helper to keep LocalStorage lightweight (< 60KB per photo)
function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 800;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.onerror = reject;
      img.src = e.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
