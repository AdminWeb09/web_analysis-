import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { 
  Sparkles, 
  Send, 
  CornerDownLeft, 
  RotateCcw, 
  HelpCircle,
  Clock,
  Briefcase,
  AlertCircle
} from "lucide-react";

interface Props {
  onRefreshDashboard: () => void;
}

const SHIFTING_MESSAGES = [
  "Menganalisis porsi volume stok per lokasi rak...",
  "Mengumpulkan data kargo pengiriman aktif saat ini...",
  "Mengkalkulasikan estimasi nilai aset dan titik kritis reorder...",
  "Menjalankan algoritma optimalisasi rute kurir...",
  "Generasi strategi audit pergudangan dari Gemini..."
];

export default function AiAssistant({ onRefreshDashboard }: Props) {
  const [question, setQuestion] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

  // Suggested questions in Indonesian
  const sampleSuggestions = [
    "Daftar barang apa saja yang harus di-restock segera beserta kalkulasi nilainya?",
    "Bagaimana strategi optimal memilih kurir pengiriman berbiaya rendah dan aman?",
    "Produk apa saja yang perputarannya paling cepat dan lambat?",
    "Rancang saran penataan lokasi rak berdasarkan status keselamatan gudang."
  ];

  // Rotate loading message
  useEffect(() => {
    let interval: any;
    if (loading) {
      interval = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % SHIFTING_MESSAGES.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const fetchAIAnalysis = async (customQ?: string) => {
    setLoading(true);
    setResponse("");
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ customQuestion: customQ || "" }),
      });

      if (!res.ok) {
        throw new Error("Gagal memperoleh respons dari database server.");
      }

      const data = await res.json();
      setResponse(data.result);
    } catch (err: any) {
      setResponse(`### ⚠️ Terjadi Gangguan Koneksi\n\nGagal memanggil asisten Kecerdasan Buatan. Alasan: \`${err.message}\`. Pastikan Kunci API Gemini Anda sudah terpasang dengan aman pada panel Secrets di AI Studio.`);
    } finally {
      setLoading(false);
    }
  };

  // Perform initial auto audit on click of button or mount
  useEffect(() => {
    fetchAIAnalysis();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    fetchAIAnalysis(question);
    setQuestion("");
  };

  const handleSuggestionClick = (text: string) => {
    setQuestion("");
    fetchAIAnalysis(text);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Left controls: Suggestion & quick instructions */}
      <div className="space-y-4 lg:col-span-1">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5 border-b border-slate-100 pb-2.5 mb-3.5">
            <Sparkles size={16} className="text-indigo-650" />
            AI Co-Pilot Gudang
          </h4>
          <p className="text-xs text-slate-500 leading-relaxed">
            Asisten cerdas kami dilatih khusus menggunakan data ketersediaan barang di rak dan log perjalanan ekspedisi Anda yang mutakhir.
          </p>

          <button 
            onClick={() => fetchAIAnalysis()}
            disabled={loading}
            className="mt-4 w-full justify-center bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg py-2.5 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw size={14} /> Regenerasi Audit Sistem
          </button>
        </div>

        {/* Dynamic Prompt Helper Suggestions */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <h4 className="font-bold text-slate-900 text-xs tracking-wider uppercase mb-3 text-slate-450">Pertanyaan Terpopuler</h4>
          <div className="space-y-2">
            {sampleSuggestions.map((s, index) => (
              <button 
                key={index}
                onClick={() => handleSuggestionClick(s)}
                disabled={loading}
                className="w-full text-left p-2.5 rounded-lg border border-slate-100 hover:border-indigo-150 hover:bg-slate-50 text-[11px] font-medium text-slate-700 leading-normal transition-all cursor-pointer block disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main output panel: Right Side */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs lg:col-span-3 flex flex-col h-[580px] overflow-hidden">
        {/* Header bar */}
        <div className="bg-slate-50 px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-indigo-650" />
            <span className="font-bold text-slate-900 text-sm">Rekomendasi Strategis AI</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Clock size={12} />
            <span>Real-time Context</span>
          </div>
        </div>

        {/* Output stream body */}
        <div className="flex-1 overflow-y-auto p-6 scroll-smooth">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full py-12">
              {/* Spinner */}
              <div className="relative flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-650"></div>
                <Sparkles size={16} className="absolute text-indigo-600 animate-pulse" />
              </div>
              <p className="font-bold text-slate-800 text-sm mt-4 animate-pulse">
                {SHIFTING_MESSAGES[loadingMsgIdx]}
              </p>
              <p className="text-xs text-slate-450 mt-1">Ini hanya memakan waktu beberapa detik...</p>
            </div>
          ) : response ? (
            <div className="markdown-body prose prose-slate max-w-none text-xs leading-relaxed text-slate-800 select-text">
              <ReactMarkdown>{response}</ReactMarkdown>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <AlertCircle size={32} className="opacity-40 mb-2" />
              <p className="text-xs font-semibold text-slate-700">Audit Belum Berjalan</p>
              <p className="text-[11px] mt-1 text-slate-500">Klik "Regenerasi Audit Sistem" atau gunakan prompt di bawah.</p>
            </div>
          )}
        </div>

        {/* Input box form footer */}
        <div className="p-4 border-t border-slate-150 bg-slate-50">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input 
              type="text"
              placeholder="Tanya asisten kargo (misal: analisis barang yang kosong)..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
              className="flex-1 bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900 font-medium"
            />
            <button 
              type="submit"
              disabled={loading || !question.trim()}
              className="bg-slate-900 hover:bg-slate-800 text-white px-4 rounded-lg flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <Send size={14} />
              <span className="hidden sm:inline font-bold text-xs pl-0.5">Kirim</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
