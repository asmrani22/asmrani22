'use client';

import React, { useState, useEffect } from 'react';
import { RepairItem, InventoryItem, ExpenseItem, ShopSettings, RepairStatus } from '@/types/repair';
import { initialTickets, initialInventory, initialExpenses, initialShopSettings } from '@/data/initialData';
import Navbar from '@/components/Navbar';
import DashboardTab from '@/components/DashboardTab';
import TicketsTab from '@/components/TicketsTab';
import InventoryTab from '@/components/InventoryTab';
import SettingsTab from '@/components/SettingsTab';
import ReportsTab from '@/components/ReportsTab';
import TrackingTab from '@/components/TrackingTab';
import AddEditTicketModal from '@/components/AddEditTicketModal';
import PrintReceiptModal from '@/components/PrintReceiptModal';
import WhatsAppModal from '@/components/WhatsAppModal';
import { Toaster, toast } from 'sonner';

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [trackingInitialQuery, setTrackingInitialQuery] = useState<string>('');

  // State with LocalStorage persistence
  const [tickets, setTickets] = useState<RepairItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_tickets');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialTickets;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_inventory');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialInventory;
  });

  const [expenses, setExpenses] = useState<ExpenseItem[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_expenses');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialExpenses;
  });

  const [shopSettings, setShopSettings] = useState<ShopSettings>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mobile_repair_settings');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) { console.error(e); }
      }
    }
    return initialShopSettings;
  });

  // Check URL params on mount for tracking query (e.g. ?track=REP-1001)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const trackVal = params.get('track');
      if (trackVal) {
        setTrackingInitialQuery(trackVal);
        setActiveTab('tracking');
      }
    }
  }, []);

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem('mobile_repair_tickets', JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_inventory', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('mobile_repair_settings', JSON.stringify(shopSettings));
  }, [shopSettings]);

  // Modal states
  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [ticketToEdit, setTicketToEdit] = useState<RepairItem | null>(null);

  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [ticketToPrint, setTicketToPrint] = useState<RepairItem | null>(null);

  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [ticketForWhatsApp, setTicketForWhatsApp] = useState<RepairItem | null>(null);

  const nextTicketNumber = React.useMemo(() => {
    if (tickets.length === 0) return 'REP-1001';
    const numbers = tickets.map(t => {
      const numStr = t.ticketNumber.replace(/[^0-9]/g, '');
      return parseInt(numStr, 10) || 1000;
    });
    const maxNum = Math.max(...numbers, 1000);
    return `REP-${maxNum + 1}`;
  }, [tickets]);

  // Handlers
  const handleSaveTicket = (ticketData: Omit<RepairItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    if (ticketData.id) {
      setTickets(prev => prev.map(t => {
        if (t.id === ticketData.id) {
          const isDeliveredNow = ticketData.status === 'تم التسليم' && t.status !== 'تم التسليم';
          return {
            ...t,
            ...ticketData,
            updatedAt: new Date().toISOString(),
            deliveredAt: isDeliveredNow ? new Date().toISOString() : t.deliveredAt,
          };
        }
        return t;
      }));
      toast.success('تم تحديث بيانات التذكرة بنجاح');
    } else {
      const newTicket: RepairItem = {
        id: 'TICKET-' + Date.now(),
        ticketNumber: ticketData.ticketNumber,
        customerName: ticketData.customerName,
        customerPhone: ticketData.customerPhone,
        deviceBrand: ticketData.deviceBrand,
        deviceModel: ticketData.deviceModel,
        faultDescription: ticketData.faultDescription,
        expectedCost: ticketData.expectedCost,
        sparePartsCost: ticketData.sparePartsCost,
        technicianNotes: ticketData.technicianNotes,
        status: ticketData.status,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        batteryLevel: ticketData.batteryLevel,
        imei: ticketData.imei,
        conditionChecklist: ticketData.conditionChecklist,
      };
      setTickets(prev => [newTicket, ...prev]);
      toast.success(`تم إنشاء التذكرة بنجاح برقم ${newTicket.ticketNumber}`);
    }
  };

  const handleUpdateStatus = (ticketId: string, newStatus: RepairStatus) => {
    setTickets(prev => prev.map(t => {
      if (t.id === ticketId) {
        const isDeliveredNow = newStatus === 'تم التسليم' && t.status !== 'تم التسليم';
        return {
          ...t,
          status: newStatus,
          updatedAt: new Date().toISOString(),
          deliveredAt: isDeliveredNow ? new Date().toISOString() : t.deliveredAt,
        };
      }
      return t;
    }));
    toast.success(`تم تحديث حالة التذكرة إلى: ${newStatus}`);
  };

  const handleDeleteTicket = (ticketId: string) => {
    setTickets(prev => prev.filter(t => t.id !== ticketId));
    toast.success('تم حذف التذكرة بنجاح');
  };

  const handleAddInventoryItem = (item: Omit<InventoryItem, 'id'>) => {
    const newItem: InventoryItem = { id: 'INV-' + Date.now(), ...item };
    setInventory(prev => [newItem, ...prev]);
    toast.success('تم إضافة قطعة الغيار للمخزون بنجاح');
  };

  const handleDeleteInventoryItem = (id: string) => {
    setInventory(prev => prev.filter(i => i.id !== id));
    toast.success('تم حذف القطعة من المخزون');
  };

  const handleAddExpense = (expense: Omit<ExpenseItem, 'id'>) => {
    const newExp: ExpenseItem = { id: 'EXP-' + Date.now(), ...expense };
    setExpenses(prev => [newExp, ...prev]);
    toast.success('تم تسجيل المصروف بنجاح');
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
    toast.success('تم حذف المصروف');
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans" dir="rtl">
      <Toaster position="top-center" richColors />
      
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        shopSettings={shopSettings}
        onOpenAddModal={() => {
          setTicketToEdit(null);
          setIsAddEditModalOpen(true);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <DashboardTab
            tickets={tickets}
            inventory={inventory}
            expenses={expenses}
            onOpenAddModal={() => {
              setTicketToEdit(null);
              setIsAddEditModalOpen(true);
            }}
            onSelectTicket={(ticket) => {
              setTicketToEdit(ticket);
              setIsAddEditModalOpen(true);
            }}
            onPrintReceipt={(ticket) => {
              setTicketToPrint(ticket);
              setIsPrintModalOpen(true);
            }}
            onSendWhatsApp={(ticket) => {
              setTicketForWhatsApp(ticket);
              setIsWhatsAppModalOpen(true);
            }}
            onChangeTab={setActiveTab}
          />
        )}

        {activeTab === 'tickets' && (
          <TicketsTab
            tickets={tickets}
            onOpenAddModal={() => {
              setTicketToEdit(null);
              setIsAddEditModalOpen(true);
            }}
            onUpdateStatus={handleUpdateStatus}
            onDeleteTicket={handleDeleteTicket}
            onSelectTicket={(ticket) => {
              setTicketToEdit(ticket);
              setIsAddEditModalOpen(true);
            }}
            onPrintReceipt={(ticket) => {
              setTicketToPrint(ticket);
              setIsPrintModalOpen(true);
            }}
            onSendWhatsApp={(ticket) => {
              setTicketForWhatsApp(ticket);
              setIsWhatsAppModalOpen(true);
            }}
            onOpenTracking={(ticketNum) => {
              setTrackingInitialQuery(ticketNum);
              setActiveTab('tracking');
            }}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryTab
            inventory={inventory}
            expenses={expenses}
            tickets={tickets}
            onAddInventoryItem={handleAddInventoryItem}
            onDeleteInventoryItem={handleDeleteInventoryItem}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsTab
            tickets={tickets}
            expenses={expenses}
            shopSettings={shopSettings}
          />
        )}

        {activeTab === 'tracking' && (
          <TrackingTab
            tickets={tickets}
            shopSettings={shopSettings}
            initialQuery={trackingInitialQuery}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            shopSettings={shopSettings}
            onUpdateSettings={setShopSettings}
          />
        )}
      </main>

      <AddEditTicketModal
        isOpen={isAddEditModalOpen}
        onClose={() => setIsAddEditModalOpen(false)}
        onSave={handleSaveTicket}
        ticketToEdit={ticketToEdit}
        nextTicketNumber={nextTicketNumber}
      />

      <PrintReceiptModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        ticket={ticketToPrint}
        shopSettings={shopSettings}
      />

      <WhatsAppModal
        isOpen={isWhatsAppModalOpen}
        onClose={() => setIsWhatsAppModalOpen(false)}
        ticket={ticketForWhatsApp}
        shopSettings={shopSettings}
      />
    </div>
  );
}
