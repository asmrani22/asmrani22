import React from 'react';
import { Wrench, LayoutDashboard, Ticket, Package, Settings, Plus, Search, BarChart3 } from 'lucide-react';
import { ShopSettings } from '@/types/repair';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  shopSettings: ShopSettings;
  onOpenAddModal: () => void;
}

export default function Navbar({ activeTab, setActiveTab, shopSettings, onOpenAddModal }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 bg-card border-b border-border shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Shop Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-md">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight text-foreground">{shopSettings.shopName}</h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                نظام إدارة الصيانة والمخزون
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-muted/60 p-1.5 rounded-xl border border-border/60">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'dashboard'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              لوحة القيادة
            </button>
            <button
              onClick={() => setActiveTab('tickets')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'tickets'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              <Ticket className="w-4 h-4" />
              التذاكر
            </button>
            <button
              onClick={() => setActiveTab('inventory')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'inventory'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              <Package className="w-4 h-4" />
              المخزون
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'reports'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              التقارير
            </button>
            <button
              onClick={() => setActiveTab('tracking')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'tracking'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              <Search className="w-4 h-4" />
              تتبع الجهاز
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'settings'
                  ? 'bg-card text-foreground shadow-xs font-semibold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
              }`}
            >
              <Settings className="w-4 h-4" />
              الإعدادات
            </button>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenAddModal}
              className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl font-medium text-sm shadow-sm hover:opacity-90 transition-all active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">إضافة جهاز جديد</span>
              <span className="sm:hidden">إضافة</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="flex lg:hidden items-center justify-around py-2 border-t border-border overflow-x-auto gap-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'dashboard' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            الرئيسية
          </button>
          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'tickets' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            <Ticket className="w-4 h-4" />
            التذاكر
          </button>
          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'inventory' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            <Package className="w-4 h-4" />
            المخزون
          </button>
          <button
            onClick={() => setActiveTab('reports')}
            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'reports' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            التقارير
          </button>
          <button
            onClick={() => setActiveTab('tracking')}
            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'tracking' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            <Search className="w-4 h-4" />
            التتبع
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium ${
              activeTab === 'settings' ? 'text-primary font-bold' : 'text-muted-foreground'
            }`}
          >
            <Settings className="w-4 h-4" />
            الإعدادات
          </button>
        </div>
      </div>
    </header>
  );
}
