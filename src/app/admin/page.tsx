'use client';

import * as React from 'react';
import { AlertCircle, Bell, Check, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui';
import { TableDetailDrawer } from '@/components/admin/TableDetailDrawer';
import { TableQrModal } from '@/components/admin/TableQrModal';
import { TableStatusGrid } from '@/components/admin/TableStatusGrid';
import { formatMXN } from '@/lib/format';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { TableStatus, TableSummary } from '@/types/domain';

interface HelpAlert {
  tableId: string;
  tableNumber: string;
  qrSlug: string;
  requestedAt: string;
}

interface HelpBroadcastPayload {
  tableId?: string;
  tableNumber?: string;
  qrSlug?: string;
  requestedAt?: string;
  resolvedAt?: string;
}

const DIGITAL_COMMISSION_SAVINGS_RATE = 0.035 * 1.16;

export default function AdminPage() {
  const [tables, setTables] = React.useState<TableSummary[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [newTableName, setNewTableName] = React.useState('');
  const [isCreatingTable, setIsCreatingTable] = React.useState(false);

  const [selectedTableId, setSelectedTableId] = React.useState<string | null>(null);
  const [qrTableId, setQrTableId] = React.useState<string | null>(null);
  const [alerts, setAlerts] = React.useState<HelpAlert[]>([]);

  const prevStatusMapRef = React.useRef<Map<string, TableStatus>>(new Map());
  const hasLoadedOnceRef = React.useRef(false);
  const alertChannelRef = React.useRef<ReturnType<
    ReturnType<typeof getSupabaseBrowserClient>['channel']
  > | null>(null);

  const fetchTables = React.useCallback(async (options?: { silent?: boolean }) => {
    if (!options?.silent) {
      setIsLoading(true);
    }

    try {
      const res = await fetch('/api/tables', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('No se pudieron consultar las mesas');
      }

      const data = (await res.json()) as { tables?: TableSummary[] };
      const nextTables = Array.isArray(data.tables) ? data.tables : [];

      if (hasLoadedOnceRef.current) {
        for (const table of nextTables) {
          const previousStatus = prevStatusMapRef.current.get(table.id);
          if (
            previousStatus &&
            previousStatus !== 'paid' &&
            table.status === 'paid'
          ) {
            toast.success(`${table.table_number} liquidada por completo`);
          }
        }
      }

      const nextStatusMap = new Map<string, TableStatus>();
      for (const table of nextTables) {
        nextStatusMap.set(table.id, table.status);
      }
      prevStatusMapRef.current = nextStatusMap;
      hasLoadedOnceRef.current = true;

      setTables(nextTables);
      setErrorMessage(null);
    } catch {
      setErrorMessage('Verifica tu conexión e intenta nuevamente');
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchTables();
  }, [fetchTables]);

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void fetchTables({ silent: true });
      }
    }, 4000);
    return () => window.clearInterval(interval);
  }, [fetchTables]);

  React.useEffect(() => {
    let supabase: ReturnType<typeof getSupabaseBrowserClient> | null = null;
    try {
      supabase = getSupabaseBrowserClient();
    } catch {
      return;
    }

    const dbChannel = supabase
      .channel('bestopay-admin-db')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tables' },
        () => {
          void fetchTables({ silent: true });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'order_items' },
        () => {
          void fetchTables({ silent: true });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'payments' },
        () => {
          void fetchTables({ silent: true });
        }
      )
      .subscribe();

    const broadcastChannel = supabase
      .channel('bestopay-table-alerts', {
        config: { broadcast: { self: true } },
      })
      .on('broadcast', { event: 'help_requested' }, ({ payload }) => {
        const data = (payload ?? {}) as HelpBroadcastPayload;
        const tableNumber = data.tableNumber?.trim() || 'Mesa';
        const tableId = data.tableId?.trim() || data.qrSlug?.trim() || tableNumber;
        const qrSlug = data.qrSlug?.trim() || '';
        const requestedAt = data.requestedAt || new Date().toISOString();

        setAlerts((current) => {
          const filtered = current.filter(
            (alert) =>
              alert.tableId !== tableId && alert.tableNumber !== tableNumber
          );
          return [
            { tableId, tableNumber, qrSlug, requestedAt },
            ...filtered,
          ];
        });
      })
      .on('broadcast', { event: 'help_resolved' }, ({ payload }) => {
        const data = (payload ?? {}) as HelpBroadcastPayload;
        const tableId = data.tableId?.trim();
        const tableNumber = data.tableNumber?.trim();

        setAlerts((current) =>
          current.filter(
            (alert) =>
              alert.tableId !== tableId && alert.tableNumber !== tableNumber
          )
        );
      })
      .subscribe();

    alertChannelRef.current = broadcastChannel;

    return () => {
      alertChannelRef.current = null;
      void supabase?.removeChannel(dbChannel);
      void supabase?.removeChannel(broadcastChannel);
    };
  }, [fetchTables]);

  async function handleCreateTable(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = newTableName.trim();
    if (!trimmedName) {
      toast.error('Escribe el nombre de la mesa');
      return;
    }

    setIsCreatingTable(true);
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableNumber: trimmedName }),
      });

      if (!res.ok) {
        let message = 'No se pudo crear la mesa';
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

      setNewTableName('');
      toast.success(`${trimmedName} lista para cobrar`);
      await fetchTables({ silent: true });
    } catch {
      toast.error('Sin conexión para crear la mesa');
    } finally {
      setIsCreatingTable(false);
    }
  }

  async function handleResolveAlert(alert: HelpAlert) {
    setAlerts((current) =>
      current.filter((item) => item.tableId !== alert.tableId)
    );

    if (alertChannelRef.current) {
      await alertChannelRef.current.send({
        type: 'broadcast',
        event: 'help_resolved',
        payload: {
          tableId: alert.tableId,
          tableNumber: alert.tableNumber,
          qrSlug: alert.qrSlug,
          resolvedAt: new Date().toISOString(),
        },
      });
    }
  }

  const openTablesCount = tables.filter(
    (table) => table.status !== 'paid'
  ).length;

  const collectedToday = tables.reduce(
    (sum, table) => sum + table.paid_total + table.tips_total,
    0
  );

  const totalTipsToday = tables.reduce(
    (sum, table) => sum + table.tips_total,
    0
  );

  const digitalPaidTotal = tables.reduce((sum, table) => {
    const tableDigital = table.payments.reduce((paymentSum, payment) => {
      if (
        payment.status === 'paid' &&
        (payment.method === 'codi_qr' || payment.method === 'codi_push')
      ) {
        return paymentSum + payment.total_amount;
      }
      return paymentSum;
    }, 0);
    return sum + tableDigital;
  }, 0);

  const commissionSavings = digitalPaidTotal * DIGITAL_COMMISSION_SAVINGS_RATE;

  const selectedTable =
    tables.find((table) => table.id === selectedTableId) ?? null;
  const qrTable = tables.find((table) => table.id === qrTableId) ?? null;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 min-h-dvh bg-[#FAFAFA] space-y-6">
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#09090B] tracking-tight">
            La Esquina del Taco
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            Control de mesas en vivo
          </p>
        </div>

        <form
          onSubmit={(event) => void handleCreateTable(event)}
          className="flex flex-col sm:flex-row sm:items-end gap-2.5"
        >
          <div className="w-full sm:w-56">
            <label
              htmlFor="new-table-name"
              className="block text-xs font-medium text-[#52525B] mb-1.5"
            >
              Nombre de mesa
            </label>
            <input
              id="new-table-name"
              type="text"
              value={newTableName}
              onChange={(event) => setNewTableName(event.target.value)}
              placeholder="Mesa 8"
              maxLength={60}
              className="min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#71717A]"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={isCreatingTable}
            className="shrink-0"
          >
            <Plus
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Crear mesa
          </Button>
        </form>
      </header>

      {errorMessage && tables.length > 0 ? (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="text-sm font-medium">{errorMessage}</span>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void fetchTables()}
            className="shrink-0 border-[#FECACA] text-[#DC2626]"
          >
            <RefreshCw
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Reintentar
          </Button>
        </div>
      ) : null}

      {alerts.length > 0 ? (
        <section aria-label="Alertas de mesas" className="space-y-2">
          {alerts.map((alert) => (
            <div
              key={`${alert.tableId}_${alert.requestedAt}`}
              role="status"
              className="bg-[#FEFCE8] border border-[#EAB308] text-[#A16207] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <Bell
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="text-sm font-medium">
                  {alert.tableNumber} solicita revisión de cuenta
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void handleResolveAlert(alert)}
                className="shrink-0 border-[#EAB308] text-[#A16207]"
              >
                <Check
                  className="h-4 w-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Atendido
              </Button>
            </div>
          ))}
        </section>
      ) : null}

      <section
        aria-label="Resumen operativo"
        className="bg-white border border-[#E4E4E7] rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4E7]"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">Mesas abiertas</p>
          <p className="mt-1.5 text-2xl font-mono tabular-nums font-semibold text-[#09090B]">
            {openTablesCount}
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-[#52525B]">
            {tables.length} mesas registradas
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">Cobrado hoy</p>
          <p className="mt-1.5 text-2xl font-mono tabular-nums font-semibold text-[#09090B]">
            {formatMXN(collectedToday)}
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-[#52525B]">
            Propinas {formatMXN(totalTipsToday)}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">
            Ahorro en comisiones
          </p>
          <p className="mt-1.5 text-2xl font-mono tabular-nums font-semibold text-[#09090B]">
            {formatMXN(commissionSavings)}
          </p>
          <p className="mt-1 text-xs font-mono tabular-nums text-[#52525B]">
            4.06% en pagos digitales
          </p>
        </div>
      </section>

      <section aria-label="Estado de mesas">
        <TableStatusGrid
          tables={tables}
          isLoading={isLoading}
          errorMessage={errorMessage}
          onRetry={() => void fetchTables()}
          onSelectTable={(table) => setSelectedTableId(table.id)}
          onOpenQr={(table) => setQrTableId(table.id)}
        />
      </section>

      <TableDetailDrawer
        table={selectedTable}
        onClose={() => setSelectedTableId(null)}
        onRefresh={() => void fetchTables({ silent: true })}
        onOpenQr={(table) => setQrTableId(table.id)}
      />

      <TableQrModal
        table={qrTable}
        onClose={() => setQrTableId(null)}
      />
    </main>
  );
}
