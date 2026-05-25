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
  Menu,
  X
} from "lucide-react";
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  onSnapshot 
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./lib/firebase";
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

  // Load real-time streamed data from Firestore directly
  useEffect(() => {
    setLoading(true);
    let inventoryReady = false;
    let shipmentsReady = false;
    let logsReady = false;

    // Check loading completion safely
    const checkCompletion = () => {
      if (inventoryReady && shipmentsReady && logsReady) {
        setLoading(false);
      }
    };

    // 1. Stream inventory
    const unsubInv = onSnapshot(
      collection(db, "inventory"),
      (snapshot) => {
        const items: InventoryItem[] = [];
        snapshot.forEach((d) => {
          items.push(d.data() as InventoryItem);
        });
        setInventory(items);
        inventoryReady = true;
        checkCompletion();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "inventory");
        setLoading(false);
      }
    );

    // 2. Stream shipments (max 15 latest)
    const unsubShip = onSnapshot(
      collection(db, "shipments"),
      (snapshot) => {
        const items: Shipment[] = [];
        snapshot.forEach((d) => {
          items.push(d.data() as Shipment);
        });
        // Sort in memory by date descending
        items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setShipments(items);
        shipmentsReady = true;
        checkCompletion();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "shipments");
        setLoading(false);
      }
    );

    // 3. Stream logs (max 15 latest)
    const unsubLogs = onSnapshot(
      collection(db, "logs"),
      (snapshot) => {
        const items: ActivityLog[] = [];
        snapshot.forEach((d) => {
          items.push(d.data() as ActivityLog);
        });
        // Sort in memory by timestamp descending
        items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setLogs(items);
        logsReady = true;
        checkCompletion();
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, "logs");
        setLoading(false);
      }
    );

    return () => {
      unsubInv();
      unsubShip();
      unsubLogs();
    };
  }, []);

  // Compute live statistics automatically whenever inventory or shipments changes
  useEffect(() => {
    let totalItemsValue = 0;
    let totalCapacity = 0;
    let currentFilled = 0;
    let lowStockCount = 0;

    inventory.forEach((item) => {
      totalItemsValue += item.stock * item.price;
      totalCapacity += item.maxCapacity;
      currentFilled += item.stock;
      if (item.stock < item.minThreshold) {
        lowStockCount++;
      }
    });

    const activeShipmentsCount = shipments.filter(
      (s) => s.status === "Diproses" || s.status === "Dalam Perjalanan"
    ).length;

    const occupancyPercent =
      totalCapacity > 0
        ? parseFloat(((currentFilled / totalCapacity) * 100).toFixed(1))
        : 0;

    setStats({
      totalItemsValue,
      occupancyPercent,
      lowStockCount,
      activeShipmentsCount,
      totalUniqueSKUs: inventory.length,
    });
  }, [inventory, shipments]);

  // Update real-time clock header every second
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date().toISOString());
    }, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  // RESTOCK DIRECT WRITE ON CLIENT
  const handleRestockItem = async (itemId: string, qty: number): Promise<boolean> => {
    const pathForQuery = `inventory/${itemId}`;
    try {
      const docRef = doc(db, "inventory", itemId);
      const itemSnap = await getDoc(docRef);

      if (!itemSnap.exists()) {
        alert("Barang tidak terdaftar di database.");
        return false;
      }

      const item = itemSnap.data() as InventoryItem;
      const finalStock = Math.min(item.maxCapacity, item.stock + qty);
      const addedReal = finalStock - item.stock;

      await updateDoc(docRef, {
        stock: finalStock,
        lastUpdated: new Date().toISOString()
      });

      // Log manually
      const logId = `log-manual-${Date.now()}`;
      await setDoc(doc(db, "logs", logId), {
        id: logId,
        timestamp: new Date().toISOString(),
        type: "incoming",
        message: `Restok manual sukses: Ditambahkan +${addedReal} ${item.unit} '${item.name}' ke ${item.location}.`
      });

      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, pathForQuery);
      return false;
    }
  };

  // DISPATCH SHIPMENT DIRECT WRITE ON CLIENT
  const handleDispatchShipment = async (courier: string, destination: string, itemId: string, qty: number): Promise<boolean> => {
    if (!courier || !destination || !itemId || qty <= 0) {
      alert("Isi data formulir pengiriman secara lengkap.");
      return false;
    }

    const pathForQuery = `shipments`;
    try {
      const itemRef = doc(db, "inventory", itemId);
      const itemSnap = await getDoc(itemRef);

      if (!itemSnap.exists()) {
        alert("Produk pengiriman tidak valid.");
        return false;
      }

      const item = itemSnap.data() as InventoryItem;
      if (item.stock < qty) {
        alert(`Stok menipis. Stok tersedia: ${item.stock} ${item.unit}.`);
        return false;
      }

      // Deduct stock
      const nextStock = item.stock - qty;
      await updateDoc(itemRef, {
        stock: nextStock,
        lastUpdated: new Date().toISOString()
      });

      // Create Shipment document
      const shpId = `SHP-${Math.floor(Math.random() * 900) + 100}`;
      const shipWeight = parseFloat(((qty * 1.5) + Math.random() * 2).toFixed(1));

      const shpDoc: Shipment = {
        id: shpId,
        courier,
        destination,
        weight: shipWeight,
        items: [{ itemId: item.id, itemName: item.name, quantity: qty }],
        date: new Date().toISOString(),
        eta: new Date(Date.now() + 48 * 3600000).toISOString(),
        status: "Diproses"
      };

      await setDoc(doc(db, "shipments", shpId), shpDoc);

      // Create standard Log
      const logId = `log-manual-ship-${Date.now()}`;
      await setDoc(doc(db, "logs", logId), {
        id: logId,
        timestamp: new Date().toISOString(),
        type: "outgoing",
        message: `Pelepasan manual sukses: ${qty} unit '${item.name}' dikirim via ${courier} menuju ${destination}.`
      });

      if (nextStock < item.minThreshold) {
        const alarmId = `log-alarm-${Date.now()}`;
        await setDoc(doc(db, "logs", alarmId), {
          id: alarmId,
          timestamp: new Date().toISOString(),
          type: "warning",
          message: `Peringatan Kritis: Stok '${item.name}' berkurang ke ${nextStock} ${item.unit} (Di bawah ambang batas minimum ${item.minThreshold}).`
        });
      }

      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, pathForQuery);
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
                  onRefreshDashboard={() => {}}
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
