import React, { useState } from 'react';
import { KeyRound, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';

interface SetNewPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
}

/**
 * Shown after the user arrives from a Supabase password-reset email link
 * (PASSWORD_RECOVERY session). Sets the new password via auth.updateUser.
 */
export default function SetNewPasswordModal({ isOpen, onClose, onComplete }: SetNewPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (newPassword.length < 6) {
      toast.error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('تأكيد كلمة المرور غير مطابق لكلمة المرور الجديدة');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast.error(`تعذّر حفظ كلمة المرور الجديدة: ${error.message}`);
        return;
      }
      toast.success('تم تعيين كلمة المرور الجديدة بنجاح! يمكنك الآن الدخول بكلمة المرور الجديدة في المرات القادمة');
      setNewPassword('');
      setConfirmPassword('');
      setShowNew(false);
      setShowConfirm(false);
      onComplete();
    } catch {
      toast.error('تعذّر الاتصال بقاعدة البيانات. تحقق من اتصالك بالإنترنت وحاول مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  const eyeButton = (shown: boolean, onToggle: () => void, label: string) => (
    <button
      type="button"
      onClick={onToggle}
      title={shown ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
      aria-label={label}
      className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-muted-foreground hover:text-foreground transition-all"
    >
      {shown ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  return (
    <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        dir="rtl"
        className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-md shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-lg text-foreground">تعيين كلمة مرور جديدة</h3>
            <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
              لقد وصلت إلى هنا عبر رابط استعادة كلمة المرور المُرسل إلى بريدك. أدخل كلمة المرور الجديدة لحساب ورشتك.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">كلمة المرور الجديدة</label>
            <div className="relative">
              <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-12 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring text-left"
                dir="ltr"
              />
              {eyeButton(showNew, () => setShowNew((v) => !v), 'إظهار أو إخفاء كلمة المرور الجديدة')}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">تأكيد كلمة المرور الجديدة</label>
            <div className="relative">
              <Lock className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type={showConfirm ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-12 pr-10 py-3 bg-background border border-input rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-ring text-left"
                dir="ltr"
              />
              {eyeButton(showConfirm, () => setShowConfirm((v) => !v), 'إظهار أو إخفاء تأكيد كلمة المرور')}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all disabled:opacity-60 disabled:pointer-events-none"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          حفظ كلمة المرور الجديدة
        </button>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2 rounded-2xl text-muted-foreground font-bold text-sm hover:text-foreground transition-all"
        >
          إلغاء والمتابعة بالجلسة الحالية
        </button>
      </form>
    </div>
  );
}
