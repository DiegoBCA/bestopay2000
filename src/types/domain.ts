export type TableStatus = 'open' | 'partial' | 'paid';
export type ItemStatus = 'available' | 'reserved' | 'paid';
export type PaymentMethod = 'codi_qr' | 'codi_push' | 'cash' | 'card';
export type PaymentStatus = 'pending' | 'paid' | 'expired' | 'failed';

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  created_at?: string;
}

export interface TableRecord {
  id: string;
  restaurant_id: string;
  table_number: string;
  qr_slug: string;
  status: TableStatus;
  created_at: string;
  closed_at: string | null;
}

export interface OrderItem {
  id: string;
  table_id: string;
  name: string;
  price: number;
  status: ItemStatus;
  reserved_until: string | null;
  payment_id: string | null;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  table_id: string;
  payer_name: string | null;
  method: PaymentMethod;
  subtotal_amount: number;
  tip_amount: number;
  total_amount: number;
  pey_codi_id: string | null;
  num_ref: string | null;
  transaction_id: string | null;
  status: PaymentStatus;
  created_at: string;
  paid_at: string | null;
}

export interface TableSummary extends TableRecord {
  items: OrderItem[];
  payments: PaymentRecord[];
  total_bill: number;
  paid_total: number;
  remaining_total: number;
  tips_total: number;
}

export interface ExtractedTicketItem {
  name: string;
  price: number;
}

export interface ScanTicketResponse {
  extractedItems: ExtractedTicketItem[];
}

export interface CreatePaymentRequest {
  tableId: string;
  itemIds?: string[];
  equalParts?: number;
  tipAmount: number;
  method: Extract<PaymentMethod, 'codi_qr' | 'codi_push'>;
  payerName?: string;
  phoneNumber?: string;
}

export interface CodiChargePayload {
  qrString: string | null;
  qrImageBase64: string | null;
  expiresAt: string;
}

export interface CreatePaymentResponse {
  payment: PaymentRecord;
  codi: CodiChargePayload;
}

export interface ManualPayRequest {
  itemIds: string[];
  method: Extract<PaymentMethod, 'cash' | 'card'>;
  tipAmount?: number;
}

export interface ManualPayResponse {
  payment: PaymentRecord;
  tableStatus: TableStatus;
}
