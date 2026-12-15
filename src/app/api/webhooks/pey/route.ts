import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  normalizePaymentRecord,
  recalculateTableStatus,
} from '@/lib/pey/client';
import {
  isPeyPaymentConfirmedEvent,
  PeyWebhookVerificationError,
  verifyPeyWebhook,
} from '@/lib/pey/webhook';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const rawBody = await req.text();

    let payload;
    try {
      payload = verifyPeyWebhook(rawBody, req.headers);
    } catch (error) {
      const reason =
        error instanceof PeyWebhookVerificationError
          ? error.message
          : 'Error de verificación';
      console.error('Webhook rechazado por firma inválida:', reason);
      return NextResponse.json(
        { error: 'Firma inválida.' },
        { status: 401 }
      );
    }

    if (!isPeyPaymentConfirmedEvent(payload.type)) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const supabase = createSupabaseServerClient();
    let paymentRow: Record<string, unknown> | null = null;

    const { data: byTransaction, error: txLookupError } = await supabase
      .from('payments')
      .select('*')
      .eq('transaction_id', payload.transactionId)
      .maybeSingle();

    if (txLookupError) {
      console.error(
        'Error al buscar pago por transactionId:',
        txLookupError.message
      );
      return NextResponse.json(
        { error: 'Error interno al consultar el pago.' },
        { status: 500 }
      );
    }

    if (byTransaction) {
      paymentRow = byTransaction as Record<string, unknown>;
    }

    const peyCodiId = payload.codiQrId ?? payload.codiPnId;
    if (!paymentRow && peyCodiId) {
      const { data: byCodiId, error: codiLookupError } = await supabase
        .from('payments')
        .select('*')
        .eq('pey_codi_id', peyCodiId)
        .maybeSingle();

      if (codiLookupError) {
        console.error(
          'Error al buscar pago por peyCodiId:',
          codiLookupError.message
        );
        return NextResponse.json(
          { error: 'Error interno al consultar el pago.' },
          { status: 500 }
        );
      }

      if (byCodiId) {
        paymentRow = byCodiId as Record<string, unknown>;
      }
    }

    if (!paymentRow && payload.numRef) {
      const { data: byNumRef, error: numRefLookupError } = await supabase
        .from('payments')
        .select('*')
        .eq('num_ref', payload.numRef)
        .maybeSingle();

      if (numRefLookupError) {
        console.error(
          'Error al buscar pago por numRef:',
          numRefLookupError.message
        );
        return NextResponse.json(
          { error: 'Error interno al consultar el pago.' },
          { status: 500 }
        );
      }

      if (byNumRef) {
        paymentRow = byNumRef as Record<string, unknown>;
      }
    }

    if (!paymentRow) {
      console.warn(
        'Webhook recibido sin pago coincidente en base de datos:',
        payload.type
      );
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const payment = normalizePaymentRecord(paymentRow);

    if (payment.status === 'paid') {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const paidAtIso = payload.datePaid
      ? new Date(payload.datePaid * 1000).toISOString()
      : new Date().toISOString();

    const { error: updatePaymentError } = await supabase
      .from('payments')
      .update({
        status: 'paid',
        transaction_id: payload.transactionId,
        paid_at: paidAtIso,
      })
      .eq('id', payment.id);

    if (updatePaymentError) {
      console.error(
        'Error al confirmar pago en webhook:',
        updatePaymentError.message
      );
      return NextResponse.json(
        { error: 'No se pudo actualizar el pago.' },
        { status: 500 }
      );
    }

    const { error: updateItemsError } = await supabase
      .from('order_items')
      .update({
        status: 'paid',
        reserved_until: null,
      })
      .eq('payment_id', payment.id);

    if (updateItemsError) {
      console.error(
        'Error al marcar platillos como pagados en webhook:',
        updateItemsError.message
      );
      return NextResponse.json(
        { error: 'No se pudieron actualizar los platillos del pago.' },
        { status: 500 }
      );
    }

    await recalculateTableStatus(supabase, payment.table_id);

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error('Error inesperado en POST /api/webhooks/pey:', error);
    return NextResponse.json(
      { error: 'Error interno al procesar el webhook.' },
      { status: 500 }
    );
  }
}
