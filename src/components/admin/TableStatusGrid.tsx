'use client';

import * as React from 'react';
import { QrCode, RefreshCw } from 'lucide-react';

import { Badge, Button, Card, TABLE_STATUS_LABELS } from '@/components/ui';
import { formatMXN } from '@/lib/format';
import type { TableSummary } from '@/types/domain';

export interface TableStatusGridProps {
  tables: TableSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  onSelectTable: (table: TableSummary) => void;
  onOpenQr: (table: TableSummary) => void;
}

const PROGRESS_BAR_COLORS: Record<TableSummary['status'], string> = {
  open: 'bg-[#DC2626]',
  partial: 'bg-[#EAB308]',
  paid: 'bg-[#16A34A]',
};

export function TableStatusGrid({
  tables,
  isLoading,
  errorMessage,
  onRetry,
  onSelectTable,
  onOpenQr,
}: TableStatusGridProps) {
  if (isLoading && tables.length === 0) {
    return (
      <div
        aria-label="Cargando mesas"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="bg-white border border-[#E4E4E7] rounded-xl p-5 space-y-4 animate-pulse"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-6 w-24 rounded-md bg-[#F4F4F5]" />
              <div className="h-6 w-20 rounded-md bg-[#F4F4F5]" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#E4E4E7]">
              <div className="h-10 rounded-md bg-[#F4F4F5]" />
              <div className="h-10 rounded-md bg-[#F4F4F5]" />
              <div className="h-10 rounded-md bg-[#F4F4F5]" />
              <div className="h-10 rounded-md bg-[#F4F4F5]" />
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#F4F4F5]" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-11 rounded-lg bg-[#F4F4F5]" />
              <div className="h-11 rounded-lg bg-[#F4F4F5]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (errorMessage && tables.length === 0) {
    return (
      <div className="bg-white border border-[#E4E4E7] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-heading text-base font-semibold text-[#09090B]">
            No se pudieron cargar las mesas
          </h2>
          <p className="mt-1 text-sm text-[#52525B]">{errorMessage}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Reintentar
        </Button>
      </div>
    );
  }

  if (tables.length === 0) {
    return (
      <div className="bg-white border border-[#E4E4E7] rounded-xl p-8 text-center">
        <h2 className="font-heading text-base font-semibold text-[#09090B]">
          No hay mesas registradas
        </h2>
        <p className="mt-1 text-sm text-[#52525B]">
          Crea una mesa en la parte superior para iniciar una cuenta
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {tables.map((table) => {
        const paidCount = table.items.filter((item) => item.status === 'paid').length;
        const totalItems = table.items.length;
        const progressRatio =
          table.total_bill > 0
            ? Math.min(1, Math.max(0, table.paid_total / table.total_bill))
            : table.status === 'paid'
              ? 1
              : 0;

        return (
          <Card
            key={table.id}
            statusAccent={table.status}
            padding="md"
            className="flex flex-col justify-between gap-4"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-heading text-lg font-semibold text-[#09090B] tracking-tight truncate">
                    {table.table_number}
                  </h2>
                  <p className="mt-0.5 text-xs font-mono tabular-nums text-[#71717A]">
                    {paidCount} de {totalItems} platillos pagados
                  </p>
                </div>
                <Badge variant={table.status} showDot className="shrink-0">
                  {TABLE_STATUS_LABELS[table.status]}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-[#E4E4E7] pt-3">
                <div>
                  <p className="text-xs text-[#71717A]">Total de cuenta</p>
                  <p className="mt-0.5 text-sm font-mono tabular-nums font-semibold text-[#09090B]">
                    {formatMXN(table.total_bill)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A]">Pendiente</p>
                  <p className="mt-0.5 text-sm font-mono tabular-nums font-semibold text-[#09090B]">
                    {formatMXN(table.remaining_total)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A]">Pagado</p>
                  <p className="mt-0.5 text-sm font-mono tabular-nums font-medium text-[#09090B]">
                    {formatMXN(table.paid_total)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A]">Propinas</p>
                  <p className="mt-0.5 text-sm font-mono tabular-nums font-medium text-[#52525B]">
                    {formatMXN(table.tips_total)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#71717A]">
                  <span>Avance de cobro</span>
                  <span className="font-mono tabular-nums">
                    {Math.round(progressRatio * 100)}%
                  </span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full w-full origin-left rounded-full transition-transform duration-180 ease-out-strong ${PROGRESS_BAR_COLORS[table.status]}`}
                    style={{ transform: `scaleX(${progressRatio})` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={() => onSelectTable(table)}
              >
                Abrir cuenta
              </Button>
              <Button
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
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export default TableStatusGrid;
