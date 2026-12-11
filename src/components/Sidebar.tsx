import React from 'react';
import { 
  LayoutDashboard, 
  Ticket, 
  Package, 
  BarChart3, 
  Search, 
  Settings, 
  LogOut, 
  Wrench, 
  Plus,
  User,
  Users,
  UserCheck
} from 'lucide-react';
import { ShopSettings } from '@/types/repair';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  shopSettings: ShopSettings;
  currentUser: { name: string; email: string; shopName: string } | null;
  onOpenAddModal: () => void;
  onLogout: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  shopSettings,
  currentUser,
  onOpenAddModal,
  onLogout,
}: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: 'لوحة القيادة', icon: LayoutDashboard },
    { id: 'tickets', label: 'تذاكر الصيانة', icon: Ticket },
    { id: 'inventory', label: 'المخزون والمصروفات', icon: Package },
    { id: 'suppliers', label: 'دفتر الموردين / التجار', icon: Users },
    { id: 'technicians', label: 'الفنيين والعمولات', icon: UserCheck },
    { id: 'reports', label: 'التقارير المالية', icon: BarChart3 },
    { id: 'tracking', label: 'تتبع جهازك (عام)', icon: Search },
    { id: 'settings', label: 'إعدادات الورشة', icon: Settings },
  ];

  return (
    <aside className="w-full lg:w-72 bg-sidebar border-l border-border flex flex-col shrink-0 min-h-screen">
      {/* Brand Header */}
      <div className="p-6 border-b border-border flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25">
          <Wrench className="w-5 h-5" />
        </div>
        <div className="overflow-hidden">
          <h2 className="font-extrabold text-base tracking-tight truncate text-foreground">{shopSettings.shopName}</h2>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            النظام الاحترافي نشط
          </p>
        </div>
      </div>

      {/* Quick Action Button */}
      <div className="p-4">
        <button
          onClick={onOpenAddModal}
          className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-3 px-4 rounded-2xl font-bold text-sm shadow-lg shadow-primary/25 hover:opacity-95 transition-all active:scale-98"
        >
          <Plus className="w-5 h-5" />
          استلام جهاز جديد
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* User Footer */}
      <div className="p-4 border-t border-border space-y-3 bg-muted/20">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 rounded-xl bg-secondary text-secondary-foreground flex items-center justify-center font-bold">
            <User className="w-5 h-5" />
          </div>
          <div className="overflow-hidden">
            <h4 className="font-bold text-xs truncate text-foreground">{currentUser?.name || 'مدير الورشة'}</h4>
            <p className="text-[11px] text-muted-foreground truncate">{currentUser?.email || 'admin@salesphone.com'}</p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 transition-all"
        >
          <LogOut className="w-4 h-4" />
          تسجيل الخروج / الرئيسية
        </button>
      </div>
    </aside>
  );
}
