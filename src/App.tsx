import { useState, useEffect } from "react";
import { 
  LayoutDashboard, 
  Package, 
  Truck, 
  BarChart3, 
  Sparkles, 
  Clock, 
  User, 
  Database,
  Building,
  BellRing,
  Menu,
  X
} from "lucide-react";
import { InventoryItem, Shipment, ActivityLog, DashboardStats } from "./types";
import DashboardOverview from "./components/DashboardOverview";
import InventoryManager from "./components/InventoryManager";
import ShipmentTracker from "./components/ShipmentTracker";
import ChartsPanel from "./components/ChartsPanel";
import AiAssistant from "./components/AiAssistant";

export default function App() {
  const [activeTab, setActiveTab] = useState<string>("overview");
  
  // Dashboard database state
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalItemsValue: 0,
    occupancyPercent: 0,
    lowStockCount: 0,
    activeShipmentsCount: 0,
    totalUniqueSKUs: 0
  });

  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date().toISOString());

  // Quick Action: restock selected item directly
  const [selectedRestockItem, setSelectedRestockItem] = useState<InventoryItem | null>(null);

  // Fetch full dashboard data
  const fetchDashboardData = async () => {
    try {
      const res = await fetch("/api/dashboard-summary");
      if (res.ok) {
        const data = await res.json();
        setInventory(data.inventory);
        setShipments(data.shipments);
        setLogs(data.logs);
        setStats(data.stats);
      }
    } catch (err) {
      console.error("Gagal sinkronisasi data dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  // Run on mount + poll every 4 seconds for real-time look
  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 4000);
    return () => clearInterval(interval);
  }, []);

  // Update real-time clock header every second
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date().toISOString());
    }, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  // RESTOCK POST
  const handleRestockItem = async (itemId: string, qty: number): Promise<boolean> => {
    try {
      const res = await fetch("/api/inventory/restock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: itemId, quantity: qty })
      });
      if (res.ok) {
        // Instant visual update before the poll
        await fetchDashboardData();
        return true;
      }
    } catch (err) {
      console.error(err);
    }
    return false;
  };

  // DISPATCH SHIPMENT POST
  const handleDispatchShipment = async (courier: string, destination: string, itemId: string, qty: number): Promise<boolean> => {
    try {
      const res = await fetch("/api/shipments/new", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courier, destination, itemId, quantity: qty })
      });
      if (res.ok) {
        await fetchDashboardData();
        return true;
      } else {
        const errData = await res.json();
        throw new Error(errData.error || "Gagal membuat pengiriman.");
      }
    } catch (err: any) {
      alert(err.message);
      return false;
    }
  };

  // Restock action callback inside overview component
  const handleRestockOverviewCallback = (item: InventoryItem) => {
    setSelectedRestockItem(item);
    setActiveTab("inventory");
  };

  const menuItems = [
    { id: "overview", label: "Dashboard Ringkasan", icon: <LayoutDashboard size={18} /> },
    { id: "inventory", label: "Data Inventaris", icon: <Package size={18} /> },
    { id: "shipments", label: "Pengiriman Barang", icon: <Truck size={18} /> },
    { id: "analytics", label: "Statistik & Visual", icon: <BarChart3 size={18} /> },
    { id: "ai", label: "Kecerdasan AI Audit", icon: <Sparkles size={18} className="text-indigo-650" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Top Header Navigation */}
      <header className="bg-slate-900 border-b border-slate-800 text-white px-5 py-3 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-1 text-slate-400 hover:text-white lg:hidden cursor-pointer"
          >
            {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          
          <div className="flex items-center gap-2">
            <div className="p-2 bg-slate-800 rounded-lg text-emerald-500 border border-slate-700">
              <Building size={18} />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold tracking-wider uppercase">Logistik & Distribusi</span>
              <h1 className="text-sm font-black text-white tracking-tight leading-none mt-0.5">Dashboard Analisis Pergudangan</h1>
            </div>
          </div>
        </div>

        {/* Real-time Meta information tags: No Larp or Telemetry, standard operator session context */}
        <div className="hidden md:flex items-center gap-6 text-xs text-slate-400 font-mono">
          <div className="flex items-center gap-1.5 bg-slate-800/60 border border-slate-700/50 py-1.5 px-3 rounded-md">
            <Clock size={13} className="text-emerald-500" />
            <span>Time: {new Date(currentTime).toLocaleTimeString("id-ID")} WIB</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800/60 border border-slate-700/50 py-1.5 px-3 rounded-md">
            <User size={13} className="text-indigo-400" />
            <span className="max-w-[140px] truncate">Admin: yayayaya890949@gmail.com</span>
          </div>
        </div>
      </header>

      {/* Main Body frame (Sidebar + Active layout grid) */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto relative">
        {/* Sidebar Container */}
        <aside 
          className={`bg-slate-900 border-r border-slate-800 text-slate-300 w-64 shrink-0 flex flex-col justify-between p-4 z-30 transition-transform duration-200 lg:translate-x-0 ${
            isSidebarOpen ? "translate-x-0 fixed inset-y-12 bottom-0 left-0" : "-translate-x-full absolute lg:relative"
          }`}
        >
          {/* Menu lists */}
          <div className="space-y-1 mt-3">
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block pl-3.5 mb-2.5">Menu Analisis</span>
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeTab === item.id 
                    ? "bg-slate-800 text-emerald-500 border-l-4 border-emerald-500 font-black pl-5" 
                    : "hover:bg-slate-800/50 hover:text-white"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {/* Database System Connectivity Indicator */}
          <div className="border-t border-slate-800 pt-4 mt-6 text-[10px] text-slate-500">
            <div className="flex items-center gap-2 mb-1.5">
              <Database size={12} className="text-emerald-500" />
              <span className="font-semibold text-slate-400">Database Engine</span>
            </div>
            <p className="leading-normal">Melacak pergerakan rak & status logistik secara konsisten di memori server.</p>
          </div>
        </aside>

        {/* Content canvas container */}
        <main className="flex-1 p-5 overflow-x-hidden min-h-0">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-[400px]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-2"></div>
              <p className="text-xs font-medium text-slate-500">Menghubungkan ke pusat server gudang...</p>
            </div>
          ) : (
            <div className="max-w-6xl mx-auto">
              {/* Tab Selector Rendering */}
              {activeTab === "overview" && (
                <DashboardOverview 
                  stats={stats}
                  inventory={inventory}
                  shipments={shipments}
                  logs={logs}
                  onTabChange={setActiveTab}
                  onRestockClick={handleRestockOverviewCallback}
                />
              )}

              {activeTab === "inventory" && (
                <InventoryManager 
                  inventory={inventory}
                  onRestock={handleRestockItem}
                  onTabChange={setActiveTab}
                />
              )}

              {activeTab === "shipments" && (
                <ShipmentTracker 
                  shipments={shipments}
                  inventory={inventory}
                  onDispatchShipment={handleDispatchShipment}
                />
              )}

              {activeTab === "analytics" && (
                <ChartsPanel 
                  inventory={inventory}
                  shipments={shipments}
                />
              )}

              {activeTab === "ai" && (
                <AiAssistant 
                  onRefreshDashboard={fetchDashboardData}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Footer System credits */}
      <footer className="bg-slate-900 border-t border-slate-800 py-3.5 px-6 text-center text-[10.5px] text-slate-500 font-mono mt-auto flex flex-col md:flex-row md:justify-between items-center gap-2">
        <span>Dashboard Analisis Pergudangan © 2026</span>
        <div className="flex items-center gap-1.5 text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
          <span>Status Sistem: Operasional Normal (Vite Full-stack CJS Engine)</span>
        </div>
      </footer>
    </div>
  );
}
