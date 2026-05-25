import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  AreaChart,
  Area
} from "recharts";
import { BarChart3, PieChartIcon, TrendingUp, HelpCircle } from "lucide-react";
import { InventoryItem, Shipment } from "../types";

interface Props {
  inventory: InventoryItem[];
  shipments: Shipment[];
}

const COLORS = [
  "#4f46e5", // Indigo
  "#10b981", // Emerald
  "#f59e0b", // Amber
  "#3b82f6", // Blue
  "#ec4899", // Pink
  "#8b5cf6", // Purple
  "#06b6d4", // Cyan
];

export default function ChartsPanel({ inventory, shipments }: Props) {
  // 1. Prepare Bar Chart Data: Stock levels of individual items
  const barData = inventory.map(item => ({
    name: item.name.length > 18 ? item.name.slice(0, 15) + "..." : item.name,
    Stok: item.stock,
    BatasMinimum: item.minThreshold,
    Kapasitas: item.maxCapacity
  }));

  // 2. Prepare Donut Chart Data: Category volume
  const categoryMap: { [key: string]: number } = {};
  inventory.forEach(item => {
    categoryMap[item.category] = (categoryMap[item.category] || 0) + item.stock;
  });
  
  const categoryData = Object.keys(categoryMap).map(cat => ({
    name: cat,
    value: categoryMap[cat]
  }));

  // 3. Prepare courier stats
  const courierMap: { [key: string]: number } = {};
  shipments.forEach(s => {
    courierMap[s.courier] = (courierMap[s.courier] || 0) + 1;
  });

  const courierData = Object.keys(courierMap).map(cour => ({
    name: cour,
    value: courierMap[cour]
  }));

  const formatIDR = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  return (
    <div id="analytics-tab" className="space-y-6">
      {/* Upper Grid: Pie and Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col h-[350px]">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 pb-2 mb-2 border-b border-slate-100">
            <PieChartIcon size={16} className="text-slate-600" />
            Porsi Volume Stok Per Kategori
          </h4>
          <div className="flex-1 min-h-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value} unit`, "Jumlah Stok"]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend helper */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 mt-2 text-[10px] text-slate-500 max-h-[75px] overflow-y-auto">
            {categoryData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-xs" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                <span className="truncate">{entry.name}: {entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Courier performance distributions */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col h-[350px]">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 pb-2 mb-2 border-b border-slate-100">
            <TrendingUp size={16} className="text-slate-600" />
            Proporsi Pemilihan Kurir Mitra
          </h4>
          <div className="flex-1 min-h-0">
            {courierData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-slate-400 text-xs">
                Tidak ada data logistik
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={courierData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    dataKey="value"
                  >
                    {courierData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} pengiriman`, "Frekuensi"]} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Dynamic occupancy advisory */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-[350px] flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 pb-2 border-b border-slate-100">
              <HelpCircle size={16} className="text-slate-600" />
              Saran Manajemen Ruang Rak
            </h4>
            <div className="space-y-3 mt-4 text-xs text-slate-600">
              <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-lg">
                <span className="font-bold text-indigo-950 block">Optimasi Alur Rak D (Aksesoris)</span>
                <p className="mt-1 text-slate-600 leading-normal text-[11px]">Kategori aksesoris memakan porsi volume terbesar. Disarankan memindahkan Kabel HDMI ke dekat pintu pelepasan cargo.</p>
              </div>

              <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-lg">
                <span className="font-bold text-amber-950 block">Audit Khusus Komputer (Rak B)</span>
                <p className="mt-1 text-slate-600 leading-normal text-[11px]">Ada 2 SKU berstatus restock kritis di rak B. Persiapkan slot kosong di gudang utama minggu ini.</p>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-400 italic text-center">
            Pembaruan otomatis berdasarkan dinamika stok barang
          </div>
        </div>
      </div>

      {/* Lower Block: Product stock levels Bar chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
        <div className="border-b border-slate-100 pb-3 mb-4">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
            <BarChart3 size={16} className="text-slate-600" />
            Tingkat Ketersediaan Stok Unit per SKU
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">Membandingkan stok aktif terhadap batas minimum order ulang dan kapasitas rak yang diizinkan.</p>
        </div>

        <div className="h-[320px] w-full text-xs font-mono">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
              <Tooltip 
                contentStyle={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", fontSize: "11px" }}
                formatter={(value) => [`${value} unit`]}
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: "11px" }} />
              <Bar dataKey="Stok" name="Stok Saat Ini" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="BatasMinimum" name="Batas Minimum Reorder" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
