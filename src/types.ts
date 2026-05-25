export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  stock: number;
  maxCapacity: number;
  minThreshold: number;
  unit: string;
  price: number;
  location: string;
  lastUpdated: string;
}

export interface Shipment {
  id: string;
  courier: string;
  destination: string;
  weight: number; // in kg
  items: {
    itemId: string;
    itemName: string;
    quantity: number;
  }[];
  date: string;
  eta: string;
  status: 'Diproses' | 'Dalam Perjalanan' | 'Tiba' | 'Batal';
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  type: 'incoming' | 'outgoing' | 'warning' | 'info';
  message: string;
}

export interface DashboardStats {
  totalItemsValue: number;
  occupancyPercent: number;
  lowStockCount: number;
  activeShipmentsCount: number;
  totalUniqueSKUs: number;
}
