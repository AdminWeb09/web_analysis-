import { motion } from "motion/react";
import { 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  Truck, 
  DollarSign, 
  Clock, 
  Activity, 
  CheckCircle, 
  ChevronRight 
} from "lucide-react";
import { InventoryItem, Shipment, ActivityLog, DashboardStats } from "../types";

interface Props {
  stats: DashboardStats;
  inventory: InventoryItem[];
  shipments: Shipment[];
  logs: ActivityLog[];
  onTabChange: (tabId: string) => void;
  onRestockClick: (item: InventoryItem) => void;
}

export default function DashboardOverview({ stats, inventory, shipments, logs, onTabChange, onRestockClick }: Props) {
  // Format IDR helper
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  const getLogIcon = (type: string) => {
    switch (type) {
      case "incoming":
        return <div className="p-1.5 rounded-full bg-emerald-50 text-emerald-600"><TrendingUp size={14} /></div>;
      case "outgoing":
        return <div className="p-1.5 rounded-full bg-blue-50 text-blue-600"><Truck size={14} /></div>;
      case "warning":
        return <div className="p-1.5 rounded-full bg-amber-50 text-amber-600"><AlertTriangle size={14} /></div>;
      default:
        return <div className="p-1.5 rounded-full bg-slate-100 text-slate-500"><Activity size={14} /></div>;
    }
  };

  const criticalItems = inventory.filter(i => i.stock < i.minThreshold).slice(0, 3);

  return (
    <div id="overview-tab" className="space-y-6">
      {/* Welcome Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 border border-slate-100 p-5 rounded-xl">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Selamat Datang di Portal Analisis Warehouse</h2>
          <p className="text-sm text-slate-500 mt-1">Sistem sinkronisasi memantau data pergudangan secara real-time dan statistik pengiriman terbaru.</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg text-emerald-800 text-xs font-semibold self-start md:self-center">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          Sinkronisasi Real-time Aktif
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Asset Valuation */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start gap-4"
        >
          <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600">
            <DollarSign size={24} />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Nilai Aset</span>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">{formatIDR(stats.totalItemsValue)}</h3>
            <span className="text-xs text-emerald-600 font-medium flex items-center gap-1 mt-1">
              <TrendingUp size={12} /> Terhitung dari stok barang
            </span>
          </div>
        </motion.div>

        {/* Occupancy Rate */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start gap-4"
        >
          <div className="p-3 bg-slate-50 rounded-lg text-slate-600">
            <Package size={24} />
          </div>
          <div className="flex-1">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tingkat Okupansi</span>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">{stats.occupancyPercent}%</h3>
            {/* Progress bar */}
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2.5 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ${
                  stats.occupancyPercent > 80 ? "bg-amber-500" : stats.occupancyPercent > 50 ? "bg-indigo-600" : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(100, stats.occupancyPercent)}%` }}
              ></div>
            </div>
            <span className="text-[11px] text-slate-500 mt-1.5 block">Kapasitas penyimpanan unit</span>
          </div>
        </motion.div>

        {/* Low Stock count */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start gap-4"
        >
          <div className="p-3 bg-amber-50 rounded-lg text-amber-600">
            <AlertTriangle size={24} />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Stok Kritis / Rendah</span>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">{stats.lowStockCount} SKU</h3>
            <span onClick={() => onTabChange("inventory")} className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-0.5 mt-1 cursor-pointer">
              Tinjau barang menipis <ChevronRight size={12} />
            </span>
          </div>
        </motion.div>

        {/* Ongoing shipments */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-start gap-4"
        >
          <div className="p-3 bg-blue-50 rounded-lg text-blue-600">
            <Truck size={24} />
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Distribusi Aktif</span>
            <h3 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">{stats.activeShipmentsCount} Kurir</h3>
            <span onClick={() => onTabChange("shipments")} className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-0.5 mt-1 cursor-pointer">
              Pantau perjalanan <ChevronRight size={12} />
            </span>
          </div>
        </motion.div>
      </div>

      {/* SECONDARY GRAPH AND RECENT HISTORY ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Live Event logs activity */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs lg:col-span-2 flex flex-col h-[500px]">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Activity className="text-indigo-600" size={18} />
              <h4 className="font-bold text-slate-900">Aliran Log Aktivitas Real-time</h4>
            </div>
            <span className="text-[11px] font-mono text-slate-400">Interval update ~12s</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3.5 pr-2 custom-scrollbar">
            {logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Clock size={32} className="opacity-40 animate-spin" />
                <p className="text-xs mt-2">Menunggu log transaksi masuk...</p>
              </div>
            ) : (
              logs.map((log, index) => (
                <motion.div 
                  key={log.id} 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-start gap-3 text-sm"
                >
                  <div className="mt-0.5 shrink-0">
                    {getLogIcon(log.type)}
                  </div>
                  <div className="flex-1">
                    <p className="text-slate-800 font-normal leading-relaxed">{log.message}</p>
                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                      {new Date(log.timestamp).toLocaleTimeString("id-ID")}
                    </span>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Mini Stock alert panel */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col h-[500px]">
          <div className="border-b border-slate-100 pb-3 mb-4">
            <h4 className="font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="text-amber-500" size={18} />
              Prioritas Action Items
            </h4>
            <p className="text-xs text-slate-500 mt-1">Stok menipis yang memerlukan reorder segera.</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3">
            {criticalItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 py-10">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-full mb-2">
                  <CheckCircle size={24} />
                </div>
                <p className="text-xs font-semibold text-slate-800">Semua Stok Aman</p>
                <p className="text-[10px] text-slate-500 text-center mt-1 px-4">Tingkat produk tercatat berada di atas ambang batas kritis reorder.</p>
              </div>
            ) : (
              criticalItems.map((item) => (
                <div key={item.id} className="border border-slate-100 p-3 rounded-lg bg-slate-50/50 hover:bg-slate-50 transition-colors flex flex-col">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold text-slate-800 line-clamp-1">{item.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold text-nowrap select-none ${
                      item.stock === 0 ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"
                    }`}>
                      {item.stock === 0 ? "KOSONG" : `Sisa ${item.stock}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-mono">
                    <span>SKU: {item.sku}</span>
                    <span>Batas Min: {item.minThreshold} {item.unit}</span>
                  </div>
                  <button 
                    onClick={() => onRestockClick(item)}
                    className="mt-3 w-full bg-slate-900 text-white rounded-md py-1.5 text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    Restock Sekarang
                  </button>
                </div>
              ))
            )}
          </div>

          {/* AI Optimizer Direct Promo Bann */}
          <div className="mt-4 p-4.5 bg-indigo-50 border border-indigo-100 rounded-xl">
            <div className="flex gap-3">
              <span className="text-base">💡</span>
              <div>
                <h5 className="text-xs font-bold text-indigo-950">Optimalisasi Berbasis AI</h5>
                <p className="text-[10.5px] text-indigo-800 leading-normal mt-0.5">Biarkan AI kami menganalisis inventaris saat ini dan mencarikan solusi hemat biaya.</p>
                <button 
                  onClick={() => onTabChange("ai")}
                  className="mt-2 text-[11px] font-semibold text-indigo-600 hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  Buka AI Asisten <ChevronRight size={10} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
