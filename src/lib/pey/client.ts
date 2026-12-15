import 'server-only';

import { randomInt } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ItemStatus,
  OrderItem,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  TableRecord,
  TableStatus,
  TableSummary,
} from '@/types/domain';

const DEFAULT_PEY_BASE_URL = 'https://api.pey.mx';
const RESERVATION_TTL_SECONDS = 360;

export class PeyApiError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'PeyApiError';
    this.statusCode = statusCode;
  }
}

export interface CreateCodiQrChargeParams {
  amount: number;
  concept: string;
  expiration?: number;
  numRef: string;
}

export interface CreateCodiQrChargeResult {
  peyCodiId: string | null;
  qrString: string | null;
  qrImageBase64: string | null;
}

export interface CreateCodiPushChargeParams {
  phoneNumber: string;
  amount: number;
  concept: string;
  expiration?: number;
  numRef: string;
}

export interface CreateCodiPushChargeResult {
  peyCodiId: string | null;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
    if (typeof val === 'number' && Number.isFinite(val)) {
      return String(val);
    }
  }
  return null;
}

export function normalizeTableRecord(row: Record<string, unknown>): TableRecord {
  return {
    id: String(row.id ?? ''),
    restaurant_id: String(row.restaurant_id ?? ''),
    table_number: String(row.table_number ?? ''),
    qr_slug: String(row.qr_slug ?? ''),
    status: (row.status as TableStatus) ?? 'open',
    created_at: String(row.created_at ?? ''),
    closed_at: typeof row.closed_at === 'string' ? row.closed_at : null,
  };
}

export function normalizeOrderItem(row: Record<string, unknown>): OrderItem {
  return {
    id: String(row.id ?? ''),
    table_id: String(row.table_id ?? ''),
    name: String(row.name ?? ''),
    price: Number(row.price ?? 0),
    status: (row.status as ItemStatus) ?? 'available',
    reserved_until:
      typeof row.reserved_until === 'string' ? row.reserved_until : null,
    payment_id: typeof row.payment_id === 'string' ? row.payment_id : null,
    created_at: String(row.created_at ?? ''),
  };
}

export function normalizePaymentRecord(
  row: Record<string, unknown>
): PaymentRecord {
  return {
    id: String(row.id ?? ''),
    table_id: String(row.table_id ?? ''),
    payer_name: typeof row.payer_name === 'string' ? row.payer_name : null,
    method: (row.method as PaymentMethod) ?? 'codi_qr',
    subtotal_amount: Number(row.subtotal_amount ?? 0),
    tip_amount: Number(row.tip_amount ?? 0),
    total_amount: Number(row.total_amount ?? 0),
    pey_codi_id: typeof row.pey_codi_id === 'string' ? row.pey_codi_id : null,
    num_ref: typeof row.num_ref === 'string' ? row.num_ref : null,
    transaction_id:
      typeof row.transaction_id === 'string' ? row.transaction_id : null,
    status: (row.status as PaymentStatus) ?? 'pending',
    created_at: String(row.created_at ?? ''),
    paid_at: typeof row.paid_at === 'string' ? row.paid_at : null,
  };
}

export function sanitizeCodiConcept(raw: string): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
    .trim();

  return cleaned.length > 0 ? cleaned : 'Cuenta BestoPay';
}

export function generateNumRef(): string {
  return String(randomInt(1000000, 10000000));
}

function getPeyConfig(): { baseUrl: string; apiKey: string } {
  const baseUrl = (process.env.PEY_API_BASE_URL || DEFAULT_PEY_BASE_URL).replace(
    /\/+$/,
    ''
  );
  const apiKey = process.env.PEY_API_KEY;

  if (!apiKey) {
    throw new PeyApiError(
      'Configuración incompleta del proveedor de pagos en el servidor.',
      500
    );
  }

  return { baseUrl, apiKey };
}

async function parseResponseJsonSafely(
  response: Response
): Promise<Record<string, unknown>> {
  const rawText = await response.text();
  if (!rawText.trim()) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    const obj = asRecord(parsed);
    return obj ?? {};
  } catch {
    return {};
  }
}

export async function createCodiQrCharge({
  amount,
  concept,
  expiration = RESERVATION_TTL_SECONDS,
  numRef,
}: CreateCodiQrChargeParams): Promise<CreateCodiQrChargeResult> {
  const { baseUrl, apiKey } = getPeyConfig();

  const response = await fetch(`${baseUrl}/codi/qr`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: roundCurrency(amount),
      concept: sanitizeCodiConcept(concept),
      expiration,
      numRef,
      generateImage: true,
    }),
  });

  const payload = await parseResponseJsonSafely(response);
  if (!response.ok) {
    const errorMsg =
      pickString(payload, ['message', 'error', 'detail']) ??
      (Object.keys(payload).length > 0 ? JSON.stringify(payload) : null) ??
      'No se pudo generar el cobro QR.';
    throw new PeyApiError(errorMsg.replace(/[-–—]/g, ' '), response.status);
  }

  const nestedData = asRecord(payload.data);
  const source = nestedData ?? payload;

  const peyCodiId =
    pickString(source, ['id', 'codiQrId']) ??
    pickString(payload, ['id', 'codiQrId']);
  const qrString =
    pickString(source, ['qrString', 'qrCode', 'qr']) ??
    pickString(payload, ['qrString', 'qrCode', 'qr']);
  const qrImageBase64 =
    pickString(source, ['qrImage', 'qrImageBase64', 'image']) ??
    pickString(payload, ['qrImage', 'qrImageBase64', 'image']);

  return {
    peyCodiId,
    qrString,
    qrImageBase64,
  };
}

export async function createCodiPushCharge({
  phoneNumber,
  amount,
  concept,
  expiration = RESERVATION_TTL_SECONDS,
  numRef,
}: CreateCodiPushChargeParams): Promise<CreateCodiPushChargeResult> {
  const { baseUrl, apiKey } = getPeyConfig();

  const response = await fetch(`${baseUrl}/codi/pn`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      phoneNumber,
      amount: roundCurrency(amount),
      concept: sanitizeCodiConcept(concept),
      expiration,
      numRef,
    }),
  });

  const payload = await parseResponseJsonSafely(response);
  if (!response.ok) {
    const errorMsg =
      pickString(payload, ['message', 'error', 'detail']) ??
      (Object.keys(payload).length > 0 ? JSON.stringify(payload) : null) ??
      'No se pudo enviar la notificación de cobro.';
    throw new PeyApiError(errorMsg.replace(/[-–—]/g, ' '), response.status);
  }

  const nestedData = asRecord(payload.data);
  const source = nestedData ?? payload;
  const peyCodiId =
    pickString(source, ['id', 'codiPnId']) ??
    pickString(payload, ['id', 'codiPnId']);

  return { peyCodiId };
}

export async function releaseExpiredReservations(
  supabase: SupabaseClient,
  tableId?: string
): Promise<void> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const paymentExpiryIso = new Date(
    nowMs - RESERVATION_TTL_SECONDS * 1000
  ).toISOString();

  let itemsQuery = supabase
    .from('order_items')
    .update({
      status: 'available',
      reserved_until: null,
      payment_id: null,
    })
    .eq('status', 'reserved')
    .lt('reserved_until', nowIso);

  if (tableId) {
    itemsQuery = itemsQuery.eq('table_id', tableId);
  }

  const { error: itemsError } = await itemsQuery;
  if (itemsError) {
    console.error('Error al liberar platillos expirados:', itemsError.message);
  }

  let paymentsQuery = supabase
    .from('payments')
    .update({ status: 'expired' })
    .eq('status', 'pending')
    .lt('created_at', paymentExpiryIso);

  if (tableId) {
    paymentsQuery = paymentsQuery.eq('table_id', tableId);
  }

  const { error: paymentsError } = await paymentsQuery;
  if (paymentsError) {
    console.error('Error al expirar pagos pendientes:', paymentsError.message);
  }
}

export function buildTableSummary(
  table: TableRecord,
  items: OrderItem[],
  payments: PaymentRecord[]
): TableSummary {
  const totalBill = roundCurrency(
    items.reduce((sum, item) => sum + item.price, 0)
  );
  const paidPayments = payments.filter((p) => p.status === 'paid');
  const paidPaymentsSubtotal = paidPayments.reduce(
    (sum, p) => sum + p.subtotal_amount,
    0
  );
  const unlinkedPaidItemsTotal = items
    .filter((item) => item.status === 'paid' && item.payment_id === null)
    .reduce((sum, item) => sum + item.price, 0);

  const paidTotal = Math.min(
    totalBill,
    roundCurrency(paidPaymentsSubtotal + unlinkedPaidItemsTotal)
  );
  const remainingTotal = Math.max(0, roundCurrency(totalBill - paidTotal));
  const tipsTotal = roundCurrency(
    paidPayments.reduce((sum, p) => sum + p.tip_amount, 0)
  );

  return {
    ...table,
    items,
    payments,
    total_bill: totalBill,
    paid_total: paidTotal,
    remaining_total: remainingTotal,
    tips_total: tipsTotal,
  };
}

export async function recalculateTableStatus(
  supabase: SupabaseClient,
  tableId: string
): Promise<TableStatus> {
  const [{ data: rawItems, error: itemsError }, { data: rawPayments, error: paymentsError }] =
    await Promise.all([
      supabase.from('order_items').select('*').eq('table_id', tableId),
      supabase.from('payments').select('*').eq('table_id', tableId),
    ]);

  if (itemsError) {
    throw new Error(`Error al consultar platillos de la mesa: ${itemsError.message}`);
  }
  if (paymentsError) {
    throw new Error(`Error al consultar pagos de la mesa: ${paymentsError.message}`);
  }

  const items = (rawItems ?? []).map((row) =>
    normalizeOrderItem(row as Record<string, unknown>)
  );
  const payments = (rawPayments ?? []).map((row) =>
    normalizePaymentRecord(row as Record<string, unknown>)
  );

  const totalBill = roundCurrency(
    items.reduce((sum, item) => sum + item.price, 0)
  );
  const paidPayments = payments.filter((p) => p.status === 'paid');
  const paidPaymentsSubtotal = paidPayments.reduce(
    (sum, p) => sum + p.subtotal_amount,
    0
  );
  const unlinkedPaidItemsTotal = items
    .filter((item) => item.status === 'paid' && item.payment_id === null)
    .reduce((sum, item) => sum + item.price, 0);
  const paidTotal = Math.min(
    totalBill,
    roundCurrency(paidPaymentsSubtotal + unlinkedPaidItemsTotal)
  );

  const allItemsPaid =
    items.length > 0 && items.every((item) => item.status === 'paid');
  const billCovered = items.length > 0 && paidTotal >= totalBill - 0.005;

  let nextStatus: TableStatus = 'open';
  let closedAt: string | null = null;

  if (allItemsPaid || billCovered) {
    nextStatus = 'paid';
    closedAt = new Date().toISOString();

    if (!allItemsPaid) {
      const { error: settleItemsError } = await supabase
        .from('order_items')
        .update({ status: 'paid', reserved_until: null })
        .eq('table_id', tableId)
        .neq('status', 'paid');

      if (settleItemsError) {
        console.error(
          'Error al liquidar platillos restantes:',
          settleItemsError.message
        );
      }
    }
  } else if (
    paidPayments.length > 0 ||
    items.some((item) => item.status === 'paid')
  ) {
    nextStatus = 'partial';
    closedAt = null;
  }

  const { error: tableUpdateError } = await supabase
    .from('tables')
    .update({ status: nextStatus, closed_at: closedAt })
    .eq('id', tableId);

  if (tableUpdateError) {
    throw new Error(
      `Error al actualizar estado de la mesa: ${tableUpdateError.message}`
    );
  }

  return nextStatus;
}
