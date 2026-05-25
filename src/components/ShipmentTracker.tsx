import { useState } from "react";
import { 
  Send, 
  Truck, 
  MapPin, 
  Calendar, 
  TrendingUp, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Package,
  ArrowRight
} from "lucide-react";
import { InventoryItem, Shipment } from "../types";

interface Props {
  shipments: Shipment[];
  inventory: InventoryItem[];
  onDispatchShipment: (courier: string, destination: string, itemId: string, quantity: number) => Promise<boolean>;
}

export default function ShipmentTracker({ shipments, inventory, onDispatchShipment }: Props) {
  const [courier, setCourier] = useState("J&T Express");
  const [destination, setDestination] = useState("Jakarta Selatan");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [quantity, setQuantity] = useState<number>(5);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const couriers = [
    "J&T Express", 
    "Sicepat Cargo", 
    "Anteraja", 
    "GoSend Instant", 
    "GrabExpress", 
    "DHL Express"
  ];

  const destinations = [
    "Jakarta Barat", 
    "Jakarta Selatan", 
    "Jakarta Timur", 
    "Jakarta Utara", 
    "Tangerang", 
    "Bekasi", 
    "Depok", 
    "Bandung",
    "Surabaya", 
    "Yogyakarta", 
    "Semaran", 
    "Medan", 
    "Makassar", 
    "Denpasar"
  ];

  // Only list items currently holding stock
  const stockAvailableItems = inventory.filter(i => i.stock > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId || !destination || !courier || quantity <= 0) {
      setErrorMsg("Harap lengkapi semua isian formulir.");
      return;
    }

    const selectedItem = inventory.find(i => i.id === selectedItemId);
    if (!selectedItem) return;

    if (selectedItem.stock < quantity) {
      setErrorMsg(`Stok tidak memadai. Tersedia sisa ${selectedItem.stock} ${selectedItem.unit}.`);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const ok = await onDispatchShipment(courier, destination, selectedItemId, quantity);
      if (ok) {
        setSuccessMsg(`Sukses! ${quantity} unit ${selectedItem.name} terdaftar untuk pengiriman.`);
        // Reset
        setSelectedItemId("");
        setQuantity(1);
        setTimeout(() => setSuccessMsg(""), 2000);
      } else {
        setErrorMsg("Gagal melakukan registrasi kargo. Hubungi IT Admin.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Gagal memproses.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: Shipment["status"]) => {
    switch (status) {
      case "Tiba":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-250 flex items-center gap-1 w-fit">
            <CheckCircle2 size={11} /> TIBA
          </span>
        );
      case "Dalam Perjalanan":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-250 flex items-center gap-1 w-fit animate-pulse">
            <Truck size={11} /> DI JALAN
          </span>
        );
      case "Diproses":
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-250 flex items-center gap-1 w-fit">
            <Clock size={11} /> DIPROSES
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-250 flex items-center gap-1 w-fit">
            <AlertCircle size={11} /> BATAL
          </span>
        );
    }
  };

  return (
    <div id="shipments-tab" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Dispatch form: Left */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Send size={18} className="text-slate-700" />
            Daftarkan Pengiriman Baru
          </h3>
          <p className="text-xs text-slate-500 mt-1">Buat dokumen jalan baru. Sistem akan langsung memotong nilai stok inventaris secara real-time.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Select Item */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Barang yang Dikirim:</label>
            <select 
              value={selectedItemId}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                const item = inventory.find(i => i.id === e.target.value);
                if (item) {
                  setQuantity(Math.min(item.stock, 5));
                }
              }}
              className="w-full py-2 px-3 border border-slate-200 rounded-lg bg-white font-medium text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            >
              <option value="">-- Pilih Barang di Rak --</option>
              {stockAvailableItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} (Sisa: {item.stock} {item.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Qty count */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Kuantitas Pengiriman:</label>
            <input 
              type="number" 
              min={1} 
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            />
          </div>

          {/* Select Courier */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Kurir / Cargo Mitra:</label>
            <select 
              value={courier}
              onChange={(e) => setCourier(e.target.value)}
              className="w-full py-2 px-3 border border-slate-200 rounded-lg bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            >
              {couriers.map((cur) => (
                <option key={cur} value={cur}>{cur}</option>
              ))}
            </select>
          </div>

          {/* Select Destination */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Lokasi Distribusi / Tujuan:</label>
            <select 
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="w-full py-2 px-3 border border-slate-200 rounded-lg bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
              required
            >
              {destinations.map((dest) => (
                <option key={dest} value={dest}>{dest}</option>
              ))}
            </select>
          </div>

          {/* Feedback messages */}
          {successMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-100 rounded-lg font-semibold text-center">
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-rose-50 text-rose-800 border border-rose-100 rounded-lg font-semibold text-center">
              {errorMsg}
            </div>
          )}

          <button 
            type="submit"
            disabled={isSubmitting || !selectedItemId}
            className="w-full bg-slate-900 text-white rounded-lg py-2.5 text-xs font-bold hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? "Mendaftarkan..." : "Lepas Surat Jalan"}
          </button>
        </form>
      </div>

      {/* Shipments Lists: Right Column */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs lg:col-span-2 flex flex-col min-h-[480px]">
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h3 className="font-bold text-slate-900">Histori Pengiriman & Pelacakan</h3>
          <p className="text-xs text-slate-500 mt-0.5">Dua puluh pengiriman logistik terbaru, diperbarui otomatis sesuai jadwal kedatangan mitra.</p>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[500px]">
          {shipments.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-450 text-xs py-12">
              <Truck size={36} className="text-slate-350 stroke-1 mb-2 mt-4" />
              <p className="font-semibold text-slate-800">Aliran Pengiriman Kosong</p>
              <p>Belum ada peluncuran logistik hari ini.</p>
            </div>
          ) : (
            shipments.map((shp) => (
              <div key={shp.id} className="border border-slate-100 p-4 rounded-xl bg-slate-50/50 hover:bg-slate-50 hover:border-slate-200 transition-all text-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  {/* Delivery identity */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-slate-900 text-sm">{shp.id}</span>
                      <span className="text-slate-400 font-mono">|</span>
                      <span className="font-semibold text-slate-600">{shp.courier}</span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-550 mt-1 pb-1">
                      <div className="flex items-center gap-1">
                        <MapPin size={12} className="text-slate-400" />
                        <span className="font-medium">{shp.destination}</span>
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <Package size={12} className="text-slate-400" />
                        <span>{shp.weight} kg</span>
                      </div>
                    </div>
                  </div>

                  {/* Badging and Actions */}
                  <div className="flex flex-col items-start md:items-end gap-1 shrink-0">
                    {getStatusBadge(shp.status)}
                    <span className="text-[10px] font-mono text-slate-400 mt-1">
                      Kirim: {new Date(shp.date).toLocaleTimeString("id-ID")}
                    </span>
                  </div>
                </div>

                {/* Items contained list */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 bg-white p-2.5 rounded-lg border border-slate-100 flex items-center justify-between">
                  <div className="flex flex-wrap gap-2">
                    {shp.items.map((it, idx) => (
                      <span key={idx} className="bg-slate-50 text-slate-800 text-[10.5px] font-semibold px-2 py-1 rounded-md border border-slate-100">
                        {it.itemName} <span className="text-indigo-600">x{it.quantity}</span>
                      </span>
                    ))}
                  </div>
                  {shp.status !== "Tiba" && (
                    <div className="flex items-center gap-1 text-[10.5px] text-indigo-650 font-bold font-mono">
                      <span>ETA: {new Date(shp.eta).toLocaleTimeString("id-ID")}</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
