'use client';

import * as React from 'react';
import { QrCode, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';

import { Badge, Button, TABLE_STATUS_LABELS } from '@/components/ui';
import {
  formatFolio,
  formatMXN,
  formatTimeMX,
  isReservationActive,
} from '@/lib/format';
import type {
  ItemStatus,
  PaymentMethod,
  TableSummary,
} from '@/types/domain';
import QuickAddMenu from './QuickAddMenu';
import TicketUploadButton from './TicketUploadButton';

export interface TableDetailDrawerProps {
  table: TableSummary | null;
  onClose: () => void;
  onRefresh: () => void;
  onOpenQr: (table: TableSummary) => void;
}

interface PendingManualConfirm {
  itemId: string;
  method: 'cash' | 'card';
}

const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  codi_qr: 'Pago QR',
  codi_push: 'Notificación celular',
  cash: 'Efectivo',
  card: 'Tarjeta',
};

function getEffectiveItemStatus(
  status: ItemStatus,
  reservedUntil: string | null
): ItemStatus {
  if (status === 'reserved' && !isReservationActive(reservedUntil)) {
    return 'available';
  }
  return status;
}

const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  available: 'Disponible',
  reserved: 'Pagándose ahora',
  paid: 'Pagado',
};

const ITEM_STATUS_CLASSES: Record<ItemStatus, string> = {
  available: 'text-[#52525B]',
  reserved: 'text-[#A16207]',
  paid: 'text-[#15803D]',
};

export function TableDetailDrawer({
  table,
  onClose,
  onRefresh,
  onOpenQr,
}: TableDetailDrawerProps) {
  const [isResetting, setIsResetting] = React.useState(false);
  const [payingItemKey, setPayingItemKey] = React.useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] =
    React.useState<PendingManualConfirm | null>(null);

  React.useEffect(() => {
    setPendingConfirm(null);
  }, [table?.id]);

  React.useEffect(() => {
    if (!pendingConfirm) {
      return;
    }
    const timer = window.setTimeout(() => {
      setPendingConfirm(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [pendingConfirm]);

  React.useEffect(() => {
    if (!table) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [table, onClose]);

  if (!table) {
    return null;
  }

  const paidPayments = table.payments.filter(
    (payment) => payment.status === 'paid'
  );

  async function handleResetTable() {
    if (!table || isResetting) {
      return;
    }
    setIsResetting(true);
    try {
      const res = await fetch(`/api/tables/${table.id}/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        let message = 'No se pudo iniciar una nueva cuenta';
        try {
          const data = (await res.json()) as { error?: string };
          if (typeof data.error === 'string' && data.error.trim()) {
            message = data.error.replace(/[-–—]/g, ' ');
          }
        } catch {
          // Conserva el mensaje general
        }
        toast.error(message);
        return;
      }

      setPendingConfirm(null);
      onRefresh();
      toast.success(`Nueva cuenta lista en ${table.table_number}`);
    } catch {
      toast.error('Sin conexión para reiniciar la mesa');
    } finally {
      setIsResetting(false);
    }
  }

  async function handleManualPayClick(
    itemId: string,
    method: 'cash' | 'card'
  ) {
    if (!table || payingItemKey) {
      return;
    }

    const isConfirming =
      pendingConfirm?.itemId === itemId && pendingConfirm?.method === method;

    if (!isConfirming) {
      setPendingConfirm({ itemId, method });
      return;
    }

    setPendingConfirm(null);
    const activeKey = `${itemId}:${method}`;
    setPayingItemKey(activeKey);

    try {
      const res = await fetch(`/api/tables/${table.id}/manual-pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemIds: [itemId],
          method,
        }),
      });

      if (!res.ok) {
        let message = 'No se pudo registrar el cobro';
        try {
          const data = (await res.json()) as { error?: string };
          if (typeof data.error === 'string' && data.error.trim()) {
            message = data.error.replace(/[-–—]/g, ' ');
          }
        } catch {
          // Conserva el mensaje general
        }
        toast.error(message);
        return;
      }

      onRefresh();
      toast.success(
        method === 'cash'
          ? 'Cobro en efectivo registrado'
          : 'Cobro con tarjeta registrado'
      );
    } catch {
      toast.error('Sin conexión para registrar el cobro');
    } finally {
      setPayingItemKey(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40 animate-bp-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-table-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg h-full bg-white border-l border-[#E4E4E7] flex flex-col animate-bp-sheet"
      >
        <header className="px-5 py-4 border-b border-[#E4E4E7] flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="drawer-table-title"
                className="font-heading text-xl font-bold text-[#09090B] tracking-tight"
              >
                {table.table_number}
              </h2>
              <Badge variant={table.status} showDot>
                {TABLE_STATUS_LABELS[table.status]}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52525B] font-mono tabular-nums">
              <span>Total {formatMXN(table.total_bill)}</span>
              <span>Pagado {formatMXN(table.paid_total)}</span>
              <span>Pendiente {formatMXN(table.remaining_total)}</span>
              <span>Propina {formatMXN(table.tips_total)}</span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar detalle"
            onClick={onClose}
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          <div className="flex flex-wrap items-start gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onOpenQr(table)}
            >
              <QrCode
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              QR de mesa
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              isLoading={isResetting}
              onClick={() => void handleResetTable()}
            >
              <RotateCcw
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Nueva cuenta
            </Button>

            <TicketUploadButton tableId={table.id} onItemsAdded={onRefresh} />
          </div>

          <section aria-labelledby="drawer-quick-add-heading" className="border-t border-[#E4E4E7] pt-5 space-y-3">
            <h3
              id="drawer-quick-add-heading"
              className="font-heading text-base font-semibold text-[#09090B]"
            >
              Agregar platillos
            </h3>
            <QuickAddMenu tableId={table.id} onItemsAdded={onRefresh} />
          </section>

          <section aria-labelledby="drawer-items-heading" className="border-t border-[#E4E4E7] pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="drawer-items-heading"
                className="font-heading text-base font-semibold text-[#09090B]"
              >
                Consumo de la mesa
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#71717A]">
                {table.items.length} platillos
              </span>
            </div>

            {table.items.length === 0 ? (
              <p className="text-sm text-[#52525B] py-2">
                Aún no hay platillos cargados en esta mesa
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E4E7]">
                {table.items.map((item) => {
                  const effectiveStatus = getEffectiveItemStatus(
                    item.status,
                    item.reserved_until
                  );
                  const isConfirmingCash =
                    pendingConfirm?.itemId === item.id &&
                    pendingConfirm?.method === 'cash';
                  const isConfirmingCard =
                    pendingConfirm?.itemId === item.id &&
                    pendingConfirm?.method === 'card';
                  const isPayingCash = payingItemKey === `${item.id}:cash`;
                  const isPayingCard = payingItemKey === `${item.id}:card`;

                  return (
                    <li
                      key={item.id}
                      className="py-3 first:pt-0 last:pb-0 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#09090B] break-words">
                            {item.name}
                          </p>
                          <p
                            className={`mt-0.5 text-xs font-medium ${ITEM_STATUS_CLASSES[effectiveStatus]}`}
                          >
                            {ITEM_STATUS_LABELS[effectiveStatus]}
                          </p>
                        </div>
                        <span className="text-sm font-mono tabular-nums font-semibold text-[#09090B] shrink-0">
                          {formatMXN(item.price)}
                        </span>
                      </div>

                      {effectiveStatus === 'available' ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant={isConfirmingCash ? 'primary' : 'secondary'}
                            size="sm"
                            isLoading={isPayingCash}
                            disabled={Boolean(payingItemKey) && !isPayingCash}
                            onClick={() =>
                              void handleManualPayClick(item.id, 'cash')
                            }
                          >
                            {isConfirmingCash
                              ? `¿Confirmar ${formatMXN(item.price)}?`
                              : 'Efectivo'}
                          </Button>
                          <Button
                            type="button"
                            variant={isConfirmingCard ? 'primary' : 'secondary'}
                            size="sm"
                            isLoading={isPayingCard}
                            disabled={Boolean(payingItemKey) && !isPayingCard}
                            onClick={() =>
                              void handleManualPayClick(item.id, 'card')
                            }
                          >
                            {isConfirmingCard
                              ? `¿Confirmar ${formatMXN(item.price)}?`
                              : 'Tarjeta'}
                          </Button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="drawer-payments-heading" className="border-t border-[#E4E4E7] pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="drawer-payments-heading"
                className="font-heading text-base font-semibold text-[#09090B]"
              >
                Pagos registrados
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#71717A]">
                {paidPayments.length} cobros
              </span>
            </div>

            {paidPayments.length === 0 ? (
              <p className="text-sm text-[#52525B] py-2">
                Aún no hay pagos confirmados en esta mesa
              </p>
            ) : (
              <ul className="divide-y divide-[#E4E4E7]">
                {paidPayments.map((payment) => {
                  const folio = formatFolio(
                    payment.transaction_id ?? payment.id
                  );
                  const methodLabel = PAYMENT_METHOD_LABELS[payment.method];
                  const paidTime = formatTimeMX(
                    payment.paid_at ?? payment.created_at
                  );

                  return (
                    <li
                      key={payment.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono tabular-nums font-semibold text-[#09090B]">
                            {folio}
                          </span>
                          <span className="text-xs text-[#52525B]">
                            {methodLabel}
                          </span>
                          {payment.payer_name ? (
                            <span className="text-xs text-[#71717A] truncate">
                              {payment.payer_name}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-0.5 flex items-center gap-3 text-xs font-mono tabular-nums text-[#71717A]">
                          <span>{paidTime}</span>
                          <span>Propina {formatMXN(payment.tip_amount)}</span>
                        </div>
                      </div>

                      <span className="text-sm font-mono tabular-nums font-semibold text-[#09090B] shrink-0">
                        {formatMXN(payment.total_amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export default TableDetailDrawer;
