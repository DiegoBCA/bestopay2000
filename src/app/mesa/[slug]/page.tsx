'use client';

import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import {
  AlertCircle,
  Bell,
  Check,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react';
import { toast } from 'sonner';
import { ItemSelectorList } from '@/components/mesa/ItemSelectorList';
import { PaymentSheet } from '@/components/mesa/PaymentSheet';
import { ReceiptPaidCard } from '@/components/mesa/ReceiptPaidCard';
import { SplitItemModal } from '@/components/mesa/SplitItemModal';
import { TipSelector } from '@/components/mesa/TipSelector';
import { Badge, Button, TABLE_STATUS_LABELS } from '@/components/ui';
import { formatMXN, isReservationActive } from '@/lib/format';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { OrderItem, PaymentRecord, TableSummary } from '@/types/domain';

type SplitMode = 'items' | 'equal';

const EQUAL_DIVISORS = [2, 3, 4, 5] as const;

interface HelpBroadcastPayload {
  tableId?: string;
  tableNumber?: string;
  qrSlug?: string;
  requestedAt?: string;
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isItemAvailable(item: OrderItem, nowMs: number): boolean {
  if (item.status === 'available') {
    return true;
  }
  if (item.status === 'reserved') {
    return !isReservationActive(item.reserved_until, nowMs);
  }
  return false;
}

export default function MesaDinerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const [table, setTable] = useState<TableSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [splitMode, setSplitMode] = useState<SplitMode>('items');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [equalParts, setEqualParts] = useState<number>(2);
  const [tipAmount, setTipAmount] = useState<number>(0);

  const [splitTargetItem, setSplitTargetItem] = useState<OrderItem | null>(null);
  const [isPaymentSheetOpen, setIsPaymentSheetOpen] = useState<boolean>(false);
  const [activePendingPayment, setActivePendingPayment] =
    useState<PaymentRecord | null>(null);
  const [confirmedPayment, setConfirmedPayment] =
    useState<PaymentRecord | null>(null);

  const [helpRequested, setHelpRequested] = useState<boolean>(false);
  const [isSendingHelp, setIsSendingHelp] = useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const alertsChannelRef = useRef<RealtimeChannel | null>(null);
  const activePendingIdRef = useRef<string | null>(null);
  activePendingIdRef.current = activePendingPayment?.id ?? null;
  const isPaymentSheetOpenRef = useRef<boolean>(false);
  isPaymentSheetOpenRef.current = isPaymentSheetOpen;

  const fetchTable = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (!silent) {
        setIsLoading(true);
        setErrorMessage(null);
      }

      try {
        const response = await fetch(
          `/api/tables?slug=${encodeURIComponent(slug)}`,
          { cache: 'no-store' }
        );

        const data = (await response.json().catch(() => ({}))) as {
          tables?: TableSummary[];
          error?: string;
        };

        if (!response.ok) {
          if (!silent) {
            setErrorMessage(
              (data.error ?? 'No pudimos cargar tu cuenta.').replace(/[-–—]/g, ' ')
            );
          }
          return;
        }

        const nextTable = data.tables?.[0] ?? null;
        if (!nextTable) {
          if (!silent) {
            setTable(null);
            setErrorMessage('No encontramos esta mesa. Verifica el código con tu mesero.');
          }
          return;
        }

        const currentNow = Date.now();
        setNowMs(currentNow);
        setTable(nextTable);
        setErrorMessage(null);

        const availableIdSet = new Set(
          nextTable.items
            .filter((item) => isItemAvailable(item, currentNow))
            .map((item) => item.id)
        );
        setSelectedItemIds((prev) => prev.filter((id) => availableIdSet.has(id)));

        const pendingId = activePendingIdRef.current;
        const isSettledNow =
          nextTable.status === 'paid' &&
          nextTable.items.length > 0 &&
          nextTable.remaining_total <= 0.005;

        if (pendingId) {
          const matchedPayment = nextTable.payments.find(
            (p) => p.id === pendingId
          );
          if (matchedPayment?.status === 'paid') {
            setActivePendingPayment(null);
            setIsPaymentSheetOpen(false);
            setSelectedItemIds([]);
            setTipAmount(0);
            setConfirmedPayment(matchedPayment);
            toast.success('Pago confirmado');
          } else if (
            matchedPayment &&
            (matchedPayment.status === 'expired' ||
              matchedPayment.status === 'failed')
          ) {
            setActivePendingPayment(null);
            toast.error('El cobro expiró. Intenta de nuevo.');
          } else if (isSettledNow) {
            const latestPaid = nextTable.payments.find(
              (p) => p.status === 'paid'
            );
            setActivePendingPayment(null);
            setIsPaymentSheetOpen(false);
            setSelectedItemIds([]);
            setTipAmount(0);
            if (latestPaid) {
              setConfirmedPayment(latestPaid);
            }
            toast.success('Cuenta liquidada');
          }
        } else if (isSettledNow && isPaymentSheetOpenRef.current) {
          const latestPaid = nextTable.payments.find(
            (p) => p.status === 'paid'
          );
          setIsPaymentSheetOpen(false);
          setSelectedItemIds([]);
          setTipAmount(0);
          if (latestPaid) {
            setConfirmedPayment(latestPaid);
          }
          toast.success('Cuenta liquidada');
        }
      } catch {
        if (!silent) {
          setErrorMessage(
            'Error de conexión al cargar la cuenta. Intenta de nuevo.'
          );
        }
      } finally {
        if (!silent) {
          setIsLoading(false);
        }
      }
    },
    [slug]
  );

  useEffect(() => {
    void fetchTable();
  }, [fetchTable]);

  // Reloj cada segundo cuando hay platillos reservados activos
  const hasActiveReservations = useMemo(() => {
    if (!table) {
      return false;
    }
    return table.items.some(
      (item) =>
        item.status === 'reserved' &&
        isReservationActive(item.reserved_until, nowMs)
    );
  }, [table, nowMs]);

  useEffect(() => {
    if (!hasActiveReservations) {
      return;
    }
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasActiveReservations]);

  // Suscripción Realtime a cambios de la mesa, platillos y pagos
  useEffect(() => {
    if (!table?.id) {
      return;
    }

    let supabase: ReturnType<typeof getSupabaseBrowserClient>;
    try {
      supabase = getSupabaseBrowserClient();
    } catch {
      return;
    }

    const channel = supabase
      .channel(`bestopay-mesa-${table.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tables',
          filter: `id=eq.${table.id}`,
        },
        () => {
          void fetchTable({ silent: true });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'order_items',
          filter: `table_id=eq.${table.id}`,
        },
        () => {
          void fetchTable({ silent: true });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payments',
          filter: `table_id=eq.${table.id}`,
        },
        () => {
          void fetchTable({ silent: true });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [table?.id, fetchTable]);

  // Suscripción al canal de alertas con mesero
  useEffect(() => {
    if (!table?.id) {
      return;
    }

    let supabase: ReturnType<typeof getSupabaseBrowserClient>;
    try {
      supabase = getSupabaseBrowserClient();
    } catch {
      return;
    }

    const alertsChannel = supabase.channel('bestopay-table-alerts', {
      config: {
        broadcast: { self: true },
      },
    });

    alertsChannel
      .on('broadcast', { event: 'help_resolved' }, (message) => {
        const payload = (message.payload ?? {}) as HelpBroadcastPayload;
        if (
          payload.tableId === table.id ||
          payload.qrSlug === table.qr_slug
        ) {
          setHelpRequested(false);
        }
      })
      .subscribe();

    alertsChannelRef.current = alertsChannel;

    return () => {
      alertsChannelRef.current = null;
      void supabase.removeChannel(alertsChannel);
    };
  }, [table?.id, table?.qr_slug]);

  const isTableFullySettledLive =
    table !== null &&
    table.status === 'paid' &&
    table.items.length > 0 &&
    table.remaining_total <= 0.005;

  // Polling de respaldo cada 3000ms durante cobro activo o 5000ms mientras la mesa siga abierta
  useEffect(() => {
    const isActiveCheckout = isPaymentSheetOpen || activePendingPayment !== null;
    if (!isActiveCheckout && (!table || isTableFullySettledLive)) {
      return;
    }

    const intervalMs = isActiveCheckout ? 3000 : 5000;
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void fetchTable({ silent: true });
      }
    }, intervalMs);

    return () => window.clearInterval(interval);
  }, [isPaymentSheetOpen, activePendingPayment, table, isTableFullySettledLive, fetchTable]);

  const availableItems = useMemo(() => {
    if (!table) {
      return [];
    }
    return table.items.filter((item) => isItemAvailable(item, nowMs));
  }, [table, nowMs]);

  const allAvailableSelected =
    availableItems.length > 0 &&
    availableItems.every((item) => selectedItemIds.includes(item.id));

  const itemsSubtotal = useMemo(() => {
    if (!table) {
      return 0;
    }
    const selectedSet = new Set(selectedItemIds);
    return roundCurrency(
      table.items
        .filter((item) => selectedSet.has(item.id) && isItemAvailable(item, nowMs))
        .reduce((sum, item) => sum + item.price, 0)
    );
  }, [table, selectedItemIds, nowMs]);

  const equalSplitSummary = useMemo(() => {
    if (!table) {
      return {
        availablePool: 0,
        perPersonAmount: 0,
        reservedItemsSubtotal: 0,
        pendingEqualSubtotal: 0,
        remainingParts: equalParts,
        hasPriorPayments: false,
      };
    }

    const reservedItems = table.items.filter(
      (item) =>
        item.status === 'reserved' &&
        item.payment_id !== null &&
        isReservationActive(item.reserved_until, nowMs)
    );
    const reservedPaymentIds = new Set(
      reservedItems.map((item) => item.payment_id as string)
    );
    const reservedItemsSubtotal = roundCurrency(
      reservedItems.reduce((sum, item) => sum + item.price, 0)
    );

    const pendingEqualPayments = table.payments.filter((p) => {
      if (p.status !== 'pending' || reservedPaymentIds.has(p.id)) {
        return false;
      }
      const createdAtMs = Date.parse(p.created_at);
      return Number.isNaN(createdAtMs) || nowMs - createdAtMs < 360 * 1000;
    });
    const pendingEqualSubtotal = roundCurrency(
      pendingEqualPayments.reduce((sum, p) => sum + p.subtotal_amount, 0)
    );

    const availablePool = Math.max(
      0,
      roundCurrency(
        table.remaining_total - reservedItemsSubtotal - pendingEqualSubtotal
      )
    );

    const linkedPaymentIds = new Set(
      table.items
        .filter((item) => item.payment_id !== null)
        .map((item) => item.payment_id as string)
    );
    const paidEqualPaymentsCount = table.payments.filter(
      (p) => p.status === 'paid' && !linkedPaymentIds.has(p.id)
    ).length;
    const activeOrPaidEqualCount =
      paidEqualPaymentsCount + pendingEqualPayments.length;
    const remainingParts = Math.max(1, equalParts - activeOrPaidEqualCount);

    const remainingCents = Math.round(availablePool * 100);
    const partCents =
      remainingCents <= 0
        ? 0
        : remainingParts === 1
          ? remainingCents
          : Math.min(
              remainingCents,
              Math.max(1, Math.round(remainingCents / remainingParts))
            );

    return {
      availablePool,
      perPersonAmount: roundCurrency(partCents / 100),
      reservedItemsSubtotal,
      pendingEqualSubtotal,
      remainingParts,
      hasPriorPayments: table.paid_total > 0.005,
    };
  }, [table, equalParts, nowMs]);

  const selectedSubtotal =
    splitMode === 'items' ? itemsSubtotal : equalSplitSummary.perPersonAmount;

  const effectiveTip = selectedSubtotal > 0 ? tipAmount : 0;
  const totalToPay = roundCurrency(selectedSubtotal + effectiveTip);

  function handleToggleItem(itemId: string) {
    setSelectedItemIds((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  }

  function handleToggleSelectAll() {
    if (allAvailableSelected) {
      setSelectedItemIds([]);
      return;
    }
    setSelectedItemIds(availableItems.map((item) => item.id));
  }

  function handleModeChange(nextMode: SplitMode) {
    setSplitMode(nextMode);
    if (nextMode === 'items' && selectedItemIds.length === 0) {
      setTipAmount(0);
    }
  }

  async function handleRequestHelp() {
    if (!table || isSendingHelp) {
      return;
    }

    setIsSendingHelp(true);
    const payload = {
      tableId: table.id,
      tableNumber: table.table_number,
      qrSlug: table.qr_slug,
      requestedAt: new Date().toISOString(),
    };

    try {
      const channel = alertsChannelRef.current;
      if (channel) {
        await channel.send({
          type: 'broadcast',
          event: 'help_requested',
          payload,
        });
      } else {
        const supabase = getSupabaseBrowserClient();
        const tempChannel = supabase.channel('bestopay-table-alerts', {
          config: { broadcast: { self: true } },
        });
        await tempChannel.send({
          type: 'broadcast',
          event: 'help_requested',
          payload,
        });
      }
      setHelpRequested(true);
      toast.success('Aviso enviado al mesero');
    } catch {
      toast.error('No pudimos enviar el aviso. Intenta de nuevo.');
    } finally {
      setIsSendingHelp(false);
    }
  }

  // Estado cargando
  if (isLoading) {
    return (
      <main className="mx-auto min-h-dvh max-w-md bg-[#FAFAFA] px-4 pt-6 pb-48">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-4 w-20 rounded bg-[#F4F4F5] animate-pulse" />
            <div className="h-7 w-28 rounded bg-[#F4F4F5] animate-pulse" />
          </div>
          <div className="h-7 w-24 rounded-md bg-[#F4F4F5] animate-pulse" />
        </div>

        <div className="mt-5 h-20 rounded-xl bg-[#F4F4F5] animate-pulse" />
        <div className="mt-5 h-12 rounded-xl bg-[#F4F4F5] animate-pulse" />

        <div className="mt-4 space-y-2">
          <div className="h-20 rounded-xl bg-[#F4F4F5] animate-pulse" />
          <div className="h-20 rounded-xl bg-[#F4F4F5] animate-pulse" />
          <div className="h-20 rounded-xl bg-[#F4F4F5] animate-pulse" />
        </div>
      </main>
    );
  }

  // Estado error / mesa no encontrada
  if (errorMessage || !table) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center bg-[#FAFAFA] px-4 py-10">
        <div className="rounded-xl border border-[#E4E4E7] bg-white p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
            <AlertCircle className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-heading text-lg font-semibold text-[#09090B]">
            No pudimos abrir tu cuenta
          </h1>
          <p className="mt-1.5 text-sm text-[#52525B]">
            {errorMessage ?? 'Mesa no encontrada.'}
          </p>
          <Button
            variant="primary"
            size="md"
            fullWidth
            onClick={() => void fetchTable()}
            className="mt-5"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Reintentar</span>
          </Button>
        </div>
      </main>
    );
  }

  const isTableFullySettled =
    table.status === 'paid' &&
    table.items.length > 0 &&
    table.remaining_total <= 0.005;

  const receiptPaymentToDisplay =
    confirmedPayment ??
    (isTableFullySettled
      ? table.payments.find((p) => p.status === 'paid') ?? null
      : null);

  const showReceipt = receiptPaymentToDisplay !== null;
  const hasItems = table.items.length > 0;
  const showCheckoutControls =
    !showReceipt && !isTableFullySettled && hasItems && table.remaining_total > 0.005;

  return (
    <div className="min-h-dvh bg-[#FAFAFA]">
      <main className="mx-auto min-h-dvh max-w-md px-4 pt-6 pb-48">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              BestoPay
            </p>
            <h1 className="mt-0.5 font-heading text-2xl font-bold text-[#09090B] tracking-tight">
              {table.table_number}
            </h1>
          </div>
          <Badge variant={table.status} showDot className="mt-1 shrink-0">
            {TABLE_STATUS_LABELS[table.status]}
          </Badge>
        </header>

        <section
          aria-label="Resumen de cuenta"
          className="mt-4 grid grid-cols-2 divide-x divide-[#E4E4E7] rounded-xl border border-[#E4E4E7] bg-white"
        >
          <div className="px-4 py-3.5">
            <p className="text-xs font-medium text-[#71717A]">Por pagar</p>
            <p className="mt-1 font-mono tabular-nums text-lg font-bold text-[#09090B]">
              {formatMXN(table.remaining_total)}
            </p>
          </div>
          <div className="px-4 py-3.5">
            <p className="text-xs font-medium text-[#71717A]">Total de mesa</p>
            <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-[#52525B]">
              {formatMXN(table.total_bill)}
            </p>
          </div>
        </section>

        {showReceipt && receiptPaymentToDisplay ? (
          <div className="mt-6">
            <ReceiptPaidCard
              table={table}
              payment={receiptPaymentToDisplay}
              onBackToTable={
                isTableFullySettled
                  ? undefined
                  : () => {
                      setConfirmedPayment(null);
                    }
              }
            />
          </div>
        ) : isTableFullySettled ? (
          <section className="mt-6 rounded-xl border border-[#E4E4E7] bg-white p-6">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#16A34A] bg-[#F0FDF4] px-2.5 py-1 text-xs font-medium text-[#15803D]">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Cuenta pagada</span>
            </span>
            <h2 className="mt-3 font-heading text-xl font-bold text-[#09090B]">
              Cuenta liquidada. Ya pueden retirarse
            </h2>
            <p className="mt-1 text-sm text-[#52525B]">
              Todos los platillos de {table.table_number} están pagados.
            </p>
          </section>
        ) : !hasItems ? (
          <section className="mt-6 rounded-xl border border-[#E4E4E7] bg-white p-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F4F5] text-[#52525B]">
              <UtensilsCrossed
                className="h-5 w-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <h2 className="mt-4 font-heading text-base font-semibold text-[#09090B]">
              Aún no hay platillos cargados
            </h2>
            <p className="mt-1.5 text-sm text-[#52525B]">
              Espera un momento mientras el mesero registra tu consumo o avísale si ya ordenaron.
            </p>
          </section>
        ) : showCheckoutControls ? (
          <>
            <div
              className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-[#F4F4F5] p-1"
              role="tablist"
              aria-label="Forma de dividir la cuenta"
            >
              <button
                type="button"
                role="tab"
                aria-selected={splitMode === 'items'}
                onClick={() => handleModeChange('items')}
                className={`min-h-[44px] rounded-lg px-3 text-sm font-medium transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
                  splitMode === 'items'
                    ? 'border border-[#E4E4E7] bg-white text-[#09090B]'
                    : 'text-[#52525B] [@media(hover:hover)]:hover:text-[#09090B]'
                }`}
              >
                Por platillo
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={splitMode === 'equal'}
                onClick={() => handleModeChange('equal')}
                className={`min-h-[44px] rounded-lg px-3 text-sm font-medium transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
                  splitMode === 'equal'
                    ? 'border border-[#E4E4E7] bg-white text-[#09090B]'
                    : 'text-[#52525B] [@media(hover:hover)]:hover:text-[#09090B]'
                }`}
              >
                Partes iguales
              </button>
            </div>

            {splitMode === 'items' ? (
              <section aria-labelledby="items-section-heading" className="mt-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2
                    id="items-section-heading"
                    className="font-heading text-sm font-semibold text-[#09090B]"
                  >
                    Elige lo que vas a pagar
                  </h2>
                  {availableItems.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleToggleSelectAll}
                      className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-xs font-semibold text-[#09090B] bg-[#F4F4F5] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#E4E4E7]"
                    >
                      {allAvailableSelected
                        ? 'Limpiar selección'
                        : 'Pagar toda la mesa'}
                    </button>
                  ) : null}
                </div>

                <ItemSelectorList
                  items={table.items}
                  selectedIds={selectedItemIds}
                  onToggleItem={handleToggleItem}
                  onSplitClick={(item) => setSplitTargetItem(item)}
                  nowMs={nowMs}
                />
              </section>
            ) : (
              <section aria-labelledby="equal-section-heading" className="mt-5">
                <h2
                  id="equal-section-heading"
                  className="font-heading text-sm font-semibold text-[#09090B]"
                >
                  Divide el saldo pendiente en partes iguales
                </h2>

                <div className="mt-3 grid grid-cols-4 gap-2">
                  {EQUAL_DIVISORS.map((divisor) => {
                    const isSelected = equalParts === divisor;
                    return (
                      <button
                        key={divisor}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setEqualParts(divisor)}
                        className={`min-h-[44px] rounded-lg border font-mono tabular-nums text-sm font-semibold transition-[background-color,border-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
                          isSelected
                            ? 'border-[#09090B] bg-[#09090B] text-white'
                            : 'border-[#E4E4E7] bg-white text-[#09090B] [@media(hover:hover)]:hover:bg-[#F4F4F5]'
                        }`}
                      >
                        ÷ {divisor}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-xl border border-[#E4E4E7] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-[#52525B]">
                      Monto por persona
                    </span>
                    <span className="font-mono tabular-nums text-xl font-bold text-[#09090B]">
                      {formatMXN(equalSplitSummary.perPersonAmount)}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#52525B]">
                    Calculado sobre el saldo disponible de{' '}
                    <span className="font-mono tabular-nums font-medium text-[#09090B]">
                      {formatMXN(equalSplitSummary.availablePool)}
                    </span>
                    {equalSplitSummary.hasPriorPayments
                      ? ' después de pagos ya confirmados.'
                      : '.'}
                  </p>

                  {equalSplitSummary.reservedItemsSubtotal > 0 ||
                  equalSplitSummary.pendingEqualSubtotal > 0 ? (
                    <p className="mt-2 rounded-lg bg-[#FEFCE8] px-3 py-2 text-xs font-medium text-[#A16207]">
                      Hay{' '}
                      <span className="font-mono tabular-nums">
                        {formatMXN(
                          roundCurrency(
                            equalSplitSummary.reservedItemsSubtotal +
                              equalSplitSummary.pendingEqualSubtotal
                          )
                        )}
                      </span>{' '}
                      en cobros en proceso por otro comensal en este momento.
                    </p>
                  ) : null}
                </div>
              </section>
            )}

            {selectedSubtotal > 0 ? (
              <TipSelector
                subtotal={selectedSubtotal}
                tipAmount={tipAmount}
                onTipChange={setTipAmount}
              />
            ) : null}
          </>
        ) : null}

        {!isTableFullySettled && !showReceipt ? (
          <div className="mt-8 flex justify-center">
            {helpRequested ? (
              <div
                role="status"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#EAB308] bg-[#FEFCE8] px-4 py-2 text-xs font-medium text-[#A16207]"
              >
                <Bell className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Aviso enviado al mesero</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleRequestHelp()}
                disabled={isSendingHelp}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-xs font-medium text-[#52525B] underline underline-offset-4 transition-colors duration-120 [@media(hover:hover)]:hover:text-[#09090B] disabled:opacity-50"
              >
                <Bell className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>¿Algo no cuadra en tu cuenta? Avisar al mesero</span>
              </button>
            )}
          </div>
        ) : null}
      </main>

      {showCheckoutControls ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E4E7] bg-white">
          <div className="mx-auto max-w-md px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="mb-2.5 flex items-center justify-between gap-3 text-xs text-[#52525B]">
              <span>
                Subtotal{' '}
                <strong className="font-mono tabular-nums font-medium text-[#09090B]">
                  {formatMXN(selectedSubtotal)}
                </strong>
                {' · '}
                Propina{' '}
                <strong className="font-mono tabular-nums font-medium text-[#09090B]">
                  {formatMXN(effectiveTip)}
                </strong>
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#09090B]">
                {formatMXN(totalToPay)}
              </span>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              disabled={selectedSubtotal <= 0}
              onClick={() => setIsPaymentSheetOpen(true)}
              className="min-h-[52px]"
            >
              {selectedSubtotal > 0 ? (
                <span>
                  Pagar{' '}
                  <span className="font-mono tabular-nums">
                    {formatMXN(totalToPay)}
                  </span>
                </span>
              ) : (
                <span>Selecciona platillos para pagar</span>
              )}
            </Button>
          </div>
        </div>
      ) : null}

      <SplitItemModal
        item={splitTargetItem}
        onClose={() => setSplitTargetItem(null)}
        onSplitSuccess={() => fetchTable({ silent: true })}
      />

      <PaymentSheet
        open={isPaymentSheetOpen}
        onClose={() => setIsPaymentSheetOpen(false)}
        tableId={table.id}
        tableNumber={table.table_number}
        mode={splitMode}
        selectedItemIds={selectedItemIds}
        equalParts={equalParts}
        subtotalAmount={selectedSubtotal}
        tipAmount={effectiveTip}
        activePayment={activePendingPayment}
        onPaymentCreated={(payment) => {
          setActivePendingPayment(payment);
          void fetchTable({ silent: true });
        }}
        onConflictRefresh={() => fetchTable({ silent: true })}
        onClearActivePayment={() => setActivePendingPayment(null)}
      />
    </div>
  );
}
