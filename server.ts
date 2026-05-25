import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { initializeApp } from "firebase/app";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  collection, 
  updateDoc 
} from "firebase/firestore";
import firebaseConfig from "./firebase-applet-config.json";
import { InventoryItem, Shipment, ActivityLog, DashboardStats } from "./src/types.js";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Firestore on the Server
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

// COMPLIANT FIRESTORE ERROR HANDLER to satisfy Skill Guide instructions
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: "server-admin",
      email: "yayayaya890949@gmail.com"
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// DEFAULT INITIAL STATE FOR DATABASING SEEDING
const DEFAULT_INVENTORY_SEED: InventoryItem[] = [
  {
    id: "inv-1",
    name: "iPhone 15 Pro 256GB",
    sku: "GDG-IP15P-001",
    category: "Gadget & HP",
    stock: 42,
    maxCapacity: 150,
    minThreshold: 30,
    unit: "unit",
    price: 18500000,
    location: "Lokasi A-01",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-2",
    name: "Laptop ASUS ROG Zephyrus",
    sku: "KMP-ASROG-002",
    category: "Komputer",
    stock: 12,
    maxCapacity: 50,
    minThreshold: 15,
    unit: "unit",
    price: 26000000,
    location: "Lokasi B-03",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-3",
    name: "Monitor LG UltraFine 27\"",
    sku: "KMP-LGLCD-003",
    category: "Komputer",
    stock: 35,
    maxCapacity: 80,
    minThreshold: 20,
    unit: "unit",
    price: 3200000,
    location: "Lokasi B-12",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-4",
    name: "Speaker Bluetooth Bose SoundLink",
    sku: "ELK-BOSSL-004",
    category: "Elektronik",
    stock: 8,
    maxCapacity: 60,
    minThreshold: 10,
    unit: "unit",
    price: 4200000,
    location: "Lokasi C-02",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-5",
    name: "Keyboard Mechanical Logitech G Pro",
    sku: "AKS-LOGTG-005",
    category: "Aksesoris",
    stock: 85,
    maxCapacity: 200,
    minThreshold: 40,
    unit: "unit",
    price: 1350000,
    location: "Lokasi D-05",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-6",
    name: "Kabel HDMI 4K Ugreen 2M",
    sku: "AKS-UGHDM-006",
    category: "Aksesoris",
    stock: 672,
    maxCapacity: 1000,
    minThreshold: 150,
    unit: "pcs",
    price: 120000,
    location: "Lokasi D-18",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-7",
    name: "AC Portable Sharp 1 PK",
    sku: "PND-SHRAC-007",
    category: "Elektronik",
    stock: 22,
    maxCapacity: 40,
    minThreshold: 10,
    unit: "unit",
    price: 3890000,
    location: "Lokasi C-10",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-8",
    name: "Router ASUS RT-AX WiFi 6",
    sku: "KMP-ASRTR-008",
    category: "Komputer",
    stock: 6,
    maxCapacity: 40,
    minThreshold: 12,
    unit: "pcs",
    price: 1850000,
    location: "Lokasi B-15",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-9",
    name: "Powerbank Anker PowerCore 20k",
    sku: "AKS-ANKPB-009",
    category: "Aksesoris",
    stock: 140,
    maxCapacity: 350,
    minThreshold: 50,
    unit: "pcs",
    price: 750000,
    location: "Lokasi D-01",
    lastUpdated: new Date().toISOString()
  },
  {
    id: "inv-10",
    name: "Smart Bulb Philips Hue RGB",
    sku: "ELK-PLHUE-010",
    category: "Elektronik",
    stock: 0,
    maxCapacity: 120,
    minThreshold: 25,
    unit: "pcs",
    price: 450000,
    location: "Lokasi C-05",
    lastUpdated: new Date().toISOString()
  }
];

const DEFAULT_SHIPMENT_SEED: Shipment[] = [
  {
    id: "SHP-001",
    courier: "J&T Express",
    destination: "Jakarta Selatan",
    weight: 2.5,
    items: [{ itemId: "inv-1", itemName: "iPhone 15 Pro 256GB", quantity: 2 }],
    date: new Date(Date.now() - 4 * 3600000).toISOString(),
    eta: new Date(Date.now() + 2 * 3600000).toISOString(),
    status: "Dalam Perjalanan"
  },
  {
    id: "SHP-002",
    courier: "Sicepat Cargo",
    destination: "Surabaya",
    weight: 48,
    items: [
      { itemId: "inv-2", itemName: "Laptop ASUS ROG Zephyrus", quantity: 2 },
      { itemId: "inv-3", itemName: "Monitor LG UltraFine 27\"", quantity: 2 }
    ],
    date: new Date(Date.now() - 24 * 3600000).toISOString(),
    eta: new Date(Date.now() - 2 * 3600000).toISOString(),
    status: "Tiba"
  },
  {
    id: "SHP-003",
    courier: "Anteraja",
    destination: "Bandung",
    weight: 1.2,
    items: [
      { itemId: "inv-5", itemName: "Keyboard Mechanical Logitech G Pro", quantity: 1 },
      { itemId: "inv-6", itemName: "Kabel HDMI 4K Ugreen 2M", quantity: 5 }
    ],
    date: new Date(Date.now() - 1 * 3600000).toISOString(),
    eta: new Date(Date.now() + 5 * 3600000).toISOString(),
    status: "Diproses"
  }
];

const DEFAULT_LOG_SEED: ActivityLog[] = [
  {
    id: "log-1",
    timestamp: new Date(Date.now() - 5 * 3600000).toISOString(),
    type: "warning",
    message: "Smart Bulb Philips Hue RGB saat ini kehabisan ketersediaan (0 pcs) di Rak C-05."
  },
  {
    id: "log-2",
    timestamp: new Date(Date.now() - 4 * 3600000).toISOString(),
    type: "outgoing",
    message: "Pengiriman SHP-001 dilepas menggunakan J&T Express menuju Jakarta Selatan."
  },
  {
    id: "log-3",
    timestamp: new Date().toISOString(),
    type: "info",
    message: "Konektivitas database Firestore berhasil diintegrasikan dengan portal audit."
  }
];

// FIRESTORE SEED RUNNER
async function seedDatabaseIfEmpty() {
  try {
    const invCol = collection(db, "inventory");
    const testSnap = await getDocs(invCol);
    if (testSnap.empty) {
      console.log("Firestore inventory collection empty. Running seeds...");
      
      // Seed inventory
      for (const item of DEFAULT_INVENTORY_SEED) {
        await setDoc(doc(db, "inventory", item.id), item);
      }

      // Seed shipments
      for (const shp of DEFAULT_SHIPMENT_SEED) {
        await setDoc(doc(db, "shipments", shp.id), shp);
      }

      // Seed logs
      for (const log of DEFAULT_LOG_SEED) {
        await setDoc(doc(db, "logs", log.id), log);
      }

      console.log("Database seeded successfully.");
    }
  } catch (err) {
    console.error("Gagal melakukan seeding firestore:", err);
  }
}

// Invoke seed passively
seedDatabaseIfEmpty();

// Lazy Gemini AI Init
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required but missing.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return aiClient;
}

// REAL-TIME FIRESTORE UPDATE SIMULATOR RUNNING CONSTANTLY IN BACKGROUND
setInterval(async () => {
  try {
    const roll = Math.random();
    
    // Read current database state
    const invSnap = await getDocs(collection(db, "inventory"));
    const items: InventoryItem[] = [];
    invSnap.forEach(d => items.push(d.data() as InventoryItem));

    if (items.length === 0) return;

    if (roll < 0.25) {
      // 1. RANDOM RESTOCK IN DB
      const target = items[Math.floor(Math.random() * items.length)];
      if (target.stock < target.maxCapacity) {
        const added = Math.floor(Math.random() * 20) + 5;
        const original = target.stock;
        const finalAmt = Math.min(target.maxCapacity, target.stock + added);
        
        await updateDoc(doc(db, "inventory", target.id), {
          stock: finalAmt,
          lastUpdated: new Date().toISOString()
        });

        const logId = `log-sim-${Date.now()}`;
        await setDoc(doc(db, "logs", logId), {
          id: logId,
          timestamp: new Date().toISOString(),
          type: "incoming",
          message: `[Simulasi Cloud] Restock otomatis: '${target.name}' bertambah ${finalAmt - original} ${target.unit} di ${target.location}.`
        });
      }
    } else if (roll < 0.55) {
      // 2. DISPATCH NEW SHIPMENT IN DB
      const activeItems = items.filter(i => i.stock > 15);
      if (activeItems.length > 0) {
        const selected = activeItems[Math.floor(Math.random() * activeItems.length)];
        const qty = Math.floor(Math.random() * 3) + 1;

        // Deduct
        await updateDoc(doc(db, "inventory", selected.id), {
          stock: selected.stock - qty,
          lastUpdated: new Date().toISOString()
        });

        const couriers = ["J&T Express", "Sicepat Cargo", "Anteraja", "GoSend Instant", "DHL Express"];
        const dests = ["Bogor", "Tangerang", "Sidoarjo", "Palembang", "Denpasar", "Surakarta"];
        const shpId = `SHP-${Math.floor(Math.random() * 800) + 200}`;

        const shpDoc: Shipment = {
          id: shpId,
          courier: couriers[Math.floor(Math.random() * couriers.length)],
          destination: dests[Math.floor(Math.random() * dests.length)],
          weight: parseFloat((Math.random() * 8 + 0.5).toFixed(1)),
          items: [{ itemId: selected.id, itemName: selected.name, quantity: qty }],
          date: new Date().toISOString(),
          eta: new Date(Date.now() + 24 * 3600000).toISOString(),
          status: "Diproses"
        };

        await setDoc(doc(db, "shipments", shpId), shpDoc);

        const logId = `log-sim-${Date.now()}`;
        await setDoc(doc(db, "logs", logId), {
          id: logId,
          timestamp: new Date().toISOString(),
          type: "outgoing",
          message: `[Simulasi Cloud] Pengeluaran kargo: ${qty} unit '${selected.name}' via ${shpDoc.courier} ke ${shpDoc.destination}.`
        });
      }
    }
  } catch (err) {
    console.error("Simulation Interval Error:", err);
  }
}, 30000); // Trigger every 30s to preserve firestore requests quota efficiently


// EXPRESS ENDPOINTS

// 1. Get complete dashboard summary stats from Firestore
app.get("/api/dashboard-summary", async (req, res) => {
  const pathForQuery = "inventory";
  try {
    // 1. Fetch Inventory
    const invCol = collection(db, "inventory");
    const invSnap = await getDocs(invCol);
    const apiInventory: InventoryItem[] = [];
    invSnap.forEach((itemDoc) => {
      apiInventory.push(itemDoc.data() as InventoryItem);
    });

    // 2. Fetch Shipments
    const shpCol = collection(db, "shipments");
    const shpSnap = await getDocs(shpCol);
    const apiShipments: Shipment[] = [];
    shpSnap.forEach((shpDoc) => {
      apiShipments.push(shpDoc.data() as Shipment);
    });

    // 3. Fetch Logs
    const logCol = collection(db, "logs");
    const logSnap = await getDocs(logCol);
    const apiLogs: ActivityLog[] = [];
    logSnap.forEach((logDoc) => {
      apiLogs.push(logDoc.data() as ActivityLog);
    });

    // Sort logs & shipments by timestamps descending in memory safely
    apiLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    apiShipments.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Compute live assets valuations & stats
    let totalItemsValue = 0;
    let totalCapacity = 0;
    let currentFilled = 0;
    let lowStockCount = 0;

    apiInventory.forEach(item => {
      totalItemsValue += item.stock * item.price;
      totalCapacity += item.maxCapacity;
      currentFilled += item.stock;
      if (item.stock < item.minThreshold) {
        lowStockCount++;
      }
    });

    const activeShipmentsCount = apiShipments.filter(s => s.status === "Diproses" || s.status === "Dalam Perjalanan").length;
    const occupancyPercent = totalCapacity > 0 ? parseFloat(((currentFilled / totalCapacity) * 100).toFixed(1)) : 0;

    const stats: DashboardStats = {
      totalItemsValue,
      occupancyPercent,
      lowStockCount,
      activeShipmentsCount,
      totalUniqueSKUs: apiInventory.length
    };

    res.json({
      stats,
      inventory: apiInventory,
      shipments: apiShipments.slice(0, 15),
      logs: apiLogs.slice(0, 15)
    });

  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, pathForQuery);
    } catch (formattedErr: any) {
      res.status(500).json({ error: formattedErr.message });
    }
  }
});

// 2. Clear / Get all inventory list
app.get("/api/inventory", async (req, res) => {
  const pathForQuery = "inventory";
  try {
    const listSnap = await getDocs(collection(db, "inventory"));
    const results: InventoryItem[] = [];
    listSnap.forEach(d => results.push(d.data() as InventoryItem));
    res.json(results);
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.LIST, pathForQuery);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
});

// 3. Restock inventory manuals
app.post("/api/inventory/restock", async (req, res) => {
  const { id, quantity } = req.body;
  const pathForQuery = `inventory/${id}`;

  if (!id || typeof quantity !== "number" || quantity <= 0) {
    return res.status(400).json({ error: "Lengkapi ID barang dan kuantitas produk." });
  }

  try {
    const docRef = doc(db, "inventory", id);
    const itemSnap = await getDoc(docRef);

    if (!itemSnap.exists()) {
      return res.status(404).json({ error: "Barang tidak terdaftar di database." });
    }

    const item = itemSnap.data() as InventoryItem;
    const finalStock = Math.min(item.maxCapacity, item.stock + quantity);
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

    res.json({ success: true, added: addedReal });

  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, pathForQuery);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
});

// 4. Dispatch a new shipments
app.post("/api/shipments/new", async (req, res) => {
  const { courier, destination, itemId, quantity } = req.body;

  if (!courier || !destination || !itemId || typeof quantity !== "number" || quantity <= 0) {
    return res.status(400).json({ error: "Isi data formulir pengiriman secara lengkap." });
  }

  const pathForQuery = `shipments`;
  try {
    const itemRef = doc(db, "inventory", itemId);
    const itemSnap = await getDoc(itemRef);

    if (!itemSnap.exists()) {
      return res.status(404).json({ error: "Produk pengiriman tidak valid." });
    }

    const item = itemSnap.data() as InventoryItem;
    if (item.stock < quantity) {
      return res.status(400).json({ error: `Stok menipis. Stok tersedia: ${item.stock} ${item.unit}.` });
    }

    // Deduct stock
    const nextStock = item.stock - quantity;
    await updateDoc(itemRef, {
      stock: nextStock,
      lastUpdated: new Date().toISOString()
    });

    // Create Shipment document
    const shpId = `SHP-${Math.floor(Math.random() * 900) + 100}`;
    const shipWeight = parseFloat(((quantity * 1.5) + Math.random() * 2).toFixed(1));

    const shpDoc: Shipment = {
      id: shpId,
      courier,
      destination,
      weight: shipWeight,
      items: [{ itemId: item.id, itemName: item.name, quantity }],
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
      message: `Pelepasan manual sukses: ${quantity} unit '${item.name}' dikirim via ${courier} menuju ${destination}.`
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

    res.json({ success: true, shipment: shpDoc });

  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, pathForQuery);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
});

// 5. AI Recommendations Analyst with Gemini-3.5-flash
app.post("/api/ai/analyze", async (req, res) => {
  try {
    const { customQuestion } = req.body;

    // Fetch live DB stats for Prompt Injection
    const inventorySnapshot = await getDocs(collection(db, "inventory"));
    const apiInventory: InventoryItem[] = [];
    inventorySnapshot.forEach(d => apiInventory.push(d.data() as InventoryItem));

    const shipmentsSnapshot = await getDocs(collection(db, "shipments"));
    const apiShipments: Shipment[] = [];
    shipmentsSnapshot.forEach(d => apiShipments.push(d.data() as Shipment));

    const itemSummaries = apiInventory.map(item => {
      const status = item.stock <= 0 ? "Kritis/Kosong" : (item.stock < item.minThreshold ? "Stok Rendah" : "Aman");
      return `- ${item.name} (${item.sku}): Stok saat ini ${item.stock} ${item.unit} (Maks: ${item.maxCapacity}, Threshold Reorder: ${item.minThreshold}). Lokasi: ${item.location}. Status: ${status}.`;
    }).join("\n");

    const shipmentSummaries = apiShipments.slice(0, 10).map(s => {
      return `- ID: ${s.id}, Kurir: ${s.courier}, Rute/Tujuan: ${s.destination}, Sifat: ${s.items.map(it => `${it.itemName} (${it.quantity})`).join(", ")}, Status: ${s.status}`;
    }).join("\n");

    const activeShipments = apiShipments.filter(s => s.status !== "Tiba" && s.status !== "Batal").length;
    const lowStockItems = apiInventory.filter(s => s.stock < s.minThreshold);
    const totalInventoryValueValue = apiInventory.reduce((acc, current) => acc + (current.stock * current.price), 0);

    const formattedInvValue = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(totalInventoryValueValue);

    const systemInstruction = `Anda adalah "AI Warehouse Optimizer", asisten analis kecerdasan buatan berpengalaman tinggi yang dipekerjakan oleh manajemen pergudangan.
Tugas Anda adalah memproses data status gudang real-time serta memberikan analisis operasional mendalam langsung dari database Firestore Cloud, merangkum masalah utama, menunjukkan item yang harus segera di-order ulang (reorder), menganalisis performa pengiriman, serta memberikan langkah-langkah strategi perbaikan konkret.

Fakta Keadaan Gudang Saat ini (Koneksi Terhubung Live Ke Firestore):
- Jumlah Jenis Barang Terdaftar (SKU): ${apiInventory.length} Jenis
- Estimasi Nilai total Aset Inventaris Terhitung: ${formattedInvValue}
- Jumlah Item berstatus Stok Kritis/Rendah: ${lowStockItems.length} item dari total ${apiInventory.length}
- Pengiriman Aktif dalam Alur Distribusi: ${activeShipments} pengiriman sedang berlangsung

Daftar Inventaris Gudang Lengkap:
${itemSummaries}

Sebagian Log Pengiriman Terakhir:
${shipmentSummaries}

Mohon jawab kueri atau berikan optimasi pergudangan secara mendalam dalam Bahasa Indonesia yang formal, taktis, bermutu tinggi, dan sangat profesional. Gunakan format Markdown yang menarik (dengan poin-poin tebal, kutipan warning, atau tabel rekomendasi jika diperlukan).`;

    const userPrompt = customQuestion && customQuestion.trim() !== "" 
      ? `Pertanyaan khusus pengguna: "${customQuestion}"\n\nTolong berikan analisis spesifik untuk menjawab pertanyaan tersebut dengan mengaitkannya langsung ke data inventaris real-time dan log pengiriman yang tersedia di atas.`
      : `Lakukan "Audit & Optimasi Pergudangan Komprehensif" rutin. Analisis masalah pergudangan yang terjadi hari ini, identifikasi produk mana yang sedang kritis atau kosong, tinjau status pengiriman, ramalkan potensi delay, dan berikan 4 rekomendasi taktis teratas yang efisien biaya bagi perusahaan logistik kami.`;

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      }
    });

    const markdownText = response.text || "Gagal memperoleh rekomendasi dari AI. Coba beberapa saat lagi.";
    res.json({ result: markdownText });
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: "Terjadi gangguan pada Server AI: " + error.message });
  }
});


// Dev / prod start server script
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
