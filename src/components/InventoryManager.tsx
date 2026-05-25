import { useState } from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  RefreshCcw, 
  TrendingDown, 
  Locate, 
  MapPin, 
  Check, 
  X,
  Sparkles
} from "lucide-react";
import { InventoryItem } from "../types";

interface Props {
  inventory: InventoryItem[];
  onRestock: (itemId: string, qty: number) => Promise<boolean>;
  onTabChange: (tabId: string) => void;
}

export default function InventoryManager({ inventory, onRestock, onTabChange }: Props) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedStatus, setSelectedStatus] = useState("Semua");
  
  // Restock action modal state
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [restockQty, setRestockQty] = useState<number>(50);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const categories = ["Semua", ...Array.from(new Set(inventory.map(i => i.category)))];
  
  const filteredItems = inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategory === "Semua" || item.category === selectedCategory;
    
    let matchesStatus = true;
    if (selectedStatus === "Aman") {
      matchesStatus = item.stock >= item.minThreshold;
    } else if (selectedStatus === "Rendah") {
      matchesStatus = item.stock > 0 && item.stock < item.minThreshold;
    } else if (selectedStatus === "Kosong") {
      matchesStatus = item.stock === 0;
    }

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getStatusBadge = (stock: number, min: number) => {
    if (stock === 0) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-200">
          Keluar Stok / Kosong
        </span>
      );
    }
    if (stock < min) {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
          Stok Rendah
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        Aman
      </span>
    );
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || restockQty <= 0) return;
    
    setIsSubmitting(true);
    setSuccessMsg("");
    try {
      const ok = await onRestock(selectedItem.id, restockQty);
      if (ok) {
        setSuccessMsg(`Berhasil restock ${restockQty} ${selectedItem.unit} untuk ${selectedItem.name}!`);
        setTimeout(() => {
          setSelectedItem(null);
          setSuccessMsg("");
        }, 1200);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div id="inventory-tab" className="space-y-6">
      {/* Header and Filter Block */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Kartu Kendali Inventaris</h3>
            <p className="text-xs text-slate-500 mt-0.5">Pantau lokasi penyimpanan, kapasitas terpasang, dan eksekusi restock manual.</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onTabChange("ai")}
              className="px-3.5 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-150 rounded-lg flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles size={14} /> Minta Audit AI
            </button>
          </div>
        </div>

        {/* Searching & Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Searching */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Cari barang, SKU, lokasi..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 bg-slate-50/50"
            />
          </div>

          {/* Filter Category */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-450 font-medium whitespace-nowrap">Kategori:</span>
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-450 font-medium whitespace-nowrap">Status:</span>
            <select 
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-2 px-3 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="Semua">Semua Status</option>
              <option value="Aman">Stok Aman</option>
              <option value="Rendah">Stok Rendah</option>
              <option value="Kosong">Habis / Kosong</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Stock Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-100">
                <th className="py-3 px-5">Nama Barang / SKU</th>
                <th className="py-3 px-4">Kategori</th>
                <th className="py-3 px-4">Lokasi Rak</th>
                <th className="py-3 px-4 text-center">Stok / Kapasitas</th>
                <th className="py-3 px-4 text-right">Harga Satuan</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <p className="text-sm font-semibold">Tidak ada barang yang cocok</p>
                    <p className="text-xs mt-1">Gunakan kata pencarian lain atau ubah filter filter.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const percentFilled = (item.stock / item.maxCapacity) * 100;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors text-xs text-slate-700">
                      {/* Name / SKU */}
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900 text-sm leading-tight">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{item.sku}</div>
                      </td>
                      
                      {/* Category */}
                      <td className="py-4 px-4 text-slate-500 font-medium">
                        {item.category}
                      </td>

                      {/* Location Rack */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <MapPin size={13} className="text-slate-400" />
                          {item.location}
                        </div>
                      </td>

                      {/* Stock / Max capacity indicator */}
                      <td className="py-4 px-4 w-44">
                        <div className="flex flex-col items-center">
                          <div className="flex justify-between w-full text-[11px] font-semibold text-slate-800 px-1">
                            <span>{item.stock} {item.unit}</span>
                            <span className="text-slate-400">/ {item.maxCapacity} {item.unit}</span>
                          </div>
                          {/* Visual mini-bar */}
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1 max-w-[130px]">
                            <div 
                              className={`h-full rounded-full ${
                                item.stock === 0 ? "bg-rose-500" : (item.stock < item.minThreshold ? "bg-amber-500" : "bg-emerald-500")
                              }`}
                              style={{ width: `${Math.min(100, percentFilled)}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>

                      {/* Price per unit */}
                      <td className="py-4 px-4 text-right font-medium font-mono text-slate-800">
                        {formatCurrency(item.price)}
                      </td>

                      {/* Status badge */}
                      <td className="py-4 px-4">
                        {getStatusBadge(item.stock, item.minThreshold)}
                      </td>

                      {/* Action buttons */}
                      <td className="py-4 px-5 text-right">
                        <button 
                          onClick={() => setSelectedItem(item)}
                          className="px-3 py-1.5 bg-slate-900 text-white rounded-md text-[11px] font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          Restock
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restock manual Dialog/Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setSelectedItem(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={18} />
            </button>

            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <RefreshCcw size={16} className="text-slate-700 animate-spin-slow" />
              Restok Barang Gudang
            </h4>
            <p className="text-xs text-slate-500 mt-1">Lakukan penambahan persediaan untuk barang terpilih.</p>

            <form onSubmit={handleRestockSubmit} className="space-y-4 mt-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div className="grid grid-cols-2 gap-2">
                  <span className="text-slate-500">Nama Barang:</span>
                  <span className="font-bold text-slate-900 text-right">{selectedItem.name}</span>
                  <span className="text-slate-500">SKU:</span>
                  <span className="font-mono text-slate-800 text-right">{selectedItem.sku}</span>
                  <span className="text-slate-500">Stok Saat Ini:</span>
                  <span className="font-semibold text-slate-800 text-right">{selectedItem.stock} {selectedItem.unit}</span>
                  <span className="text-slate-500">Kapasitas Maksimal:</span>
                  <span className="font-semibold text-slate-800 text-right">{selectedItem.maxCapacity} {selectedItem.unit}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Jumlah Restok ({selectedItem.unit}):</label>
                <input 
                  type="number" 
                  min={1} 
                  max={selectedItem.maxCapacity - selectedItem.stock}
                  value={restockQty}
                  onChange={(e) => setRestockQty(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 text-sm font-semibold"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Batas reorder agar tidak melebihi kapasitas rak: sisa +{selectedItem.maxCapacity - selectedItem.stock} {selectedItem.unit}
                </span>
              </div>

              {successMsg && (
                <div className="p-3 bg-emerald-50 text-emerald-800 rounded-lg flex items-center justify-center gap-2 font-medium">
                  <Check size={14} /> {successMsg}
                </div>
              )}

              <div className="flex gap-2.5 pt-2">
                <button 
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="flex-1 py-2 border border-slate-250 hover:bg-slate-50 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting || restockQty <= 0}
                  className="flex-1 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Memproses..." : "Konfirmasi Masuk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
