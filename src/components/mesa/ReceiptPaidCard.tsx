'use client';

import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { formatFolio, formatMXN, formatTimeMX } from '@/lib/format';
import type { PaymentMethod, PaymentRecord, TableSummary } from '@/types/domain';

export interface ReceiptPaidCardProps {
  table: TableSummary;
  payment: PaymentRecord;
  onBackToTable?: () => void;
}

const METHOD_LABELS: Record<PaymentMethod, string> = {
  codi_push: 'Notificación al celular',
  codi_qr: 'Código QR bancario',
  cash: 'Efectivo',
  card: 'Tarjeta',
};

export function ReceiptPaidCard({
  table,
  payment,
  onBackToTable,
}: ReceiptPaidCardProps) {
  const isTableFullyPaid =
    table.status === 'paid' && table.remaining_total <= 0.005;
  const folio = formatFolio(payment.transaction_id ?? payment.id);
  const paidTime = formatTimeMX(payment.paid_at ?? payment.created_at);

  return (
    <section
      aria-labelledby="receipt-heading"
      className="rounded-xl border border-[#E4E4E7] bg-white p-6"
    >
      <div className="flex flex-col items-start gap-3 pb-5 border-b border-[#E4E4E7]">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#16A34A] bg-[#F0FDF4] px-2.5 py-1 text-xs font-medium text-[#15803D]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{isTableFullyPaid ? 'Cuenta pagada' : 'Pago confirmado'}</span>
        </span>

        <div>
          <h2
            id="receipt-heading"
            className="font-heading text-xl font-bold text-[#09090B] tracking-tight"
          >
            {isTableFullyPaid
              ? 'Cuenta liquidada. Ya pueden retirarse'
              : 'Tu pago se registró correctamente'}
          </h2>
          <p className="mt-1 text-sm text-[#52525B]">
            {isTableFullyPaid
              ? `${table.table_number} quedó sin saldo pendiente.`
              : `Saldo pendiente en ${table.table_number}: `}
            {!isTableFullyPaid ? (
              <span className="font-mono tabular-nums font-semibold text-[#09090B]">
                {formatMXN(table.remaining_total)}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <dl className="divide-y divide-[#E4E4E7] text-sm">
        <div className="flex items-center justify-between py-3">
          <dt className="text-[#52525B]">Folio</dt>
          <dd className="font-mono tabular-nums font-semibold text-[#09090B]">
            {folio}
          </dd>
        </div>

        <div className="flex items-center justify-between py-3">
          <dt className="text-[#52525B]">Método</dt>
          <dd className="font-medium text-[#09090B]">
            {METHOD_LABELS[payment.method]}
          </dd>
        </div>

        {paidTime ? (
          <div className="flex items-center justify-between py-3">
            <dt className="text-[#52525B]">Hora de confirmación</dt>
            <dd className="font-mono tabular-nums font-medium text-[#09090B]">
              {paidTime}
            </dd>
          </div>
        ) : null}

        {payment.payer_name ? (
          <div className="flex items-center justify-between py-3">
            <dt className="text-[#52525B]">Pagado por</dt>
            <dd className="font-medium text-[#09090B]">{payment.payer_name}</dd>
          </div>
        ) : null}

        <div className="flex items-center justify-between py-3">
          <dt className="text-[#52525B]">Subtotal</dt>
          <dd className="font-mono tabular-nums font-medium text-[#09090B]">
            {formatMXN(payment.subtotal_amount)}
          </dd>
        </div>

        <div className="flex items-center justify-between py-3">
          <dt className="text-[#52525B]">Propina</dt>
          <dd className="font-mono tabular-nums font-medium text-[#09090B]">
            {formatMXN(payment.tip_amount)}
          </dd>
        </div>

        <div className="flex items-center justify-between pt-3.5">
          <dt className="font-heading text-base font-semibold text-[#09090B]">
            Total pagado
          </dt>
          <dd className="font-mono tabular-nums text-lg font-bold text-[#09090B]">
            {formatMXN(payment.total_amount)}
          </dd>
        </div>
      </dl>

      {!isTableFullyPaid && onBackToTable ? (
        <div className="mt-6">
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            onClick={onBackToTable}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Volver a la cuenta de la mesa</span>
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export default ReceiptPaidCard;
