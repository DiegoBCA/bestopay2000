import { randomBytes } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  normalizeOrderItem,
  normalizePaymentRecord,
  recalculateTableStatus,
  releaseExpiredReservations,
  roundCurrency,
} from '@/lib/pey/client';

export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid('Identificador de mesa inválido.');

const manualPaySchema = z.object({
  itemIds: z
    .array(z.string().uuid('Identificador de platillo inválido.'))
    .min(1, 'Debes seleccionar al menos un platillo.'),
  method: z.enum(['cash', 'card'], {
    errorMap: () => ({ message: 'Método de pago manual inválido.' }),
  }),
  tipAmount: z
    .number()
    .min(0, 'La propina no puede ser negativa.')
    .max(50000, 'La propina excede el límite permitido.')
    .optional()
    .default(0),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;

    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json(
        { error: 'Identificador de mesa inválido.' },
        { status: 400 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'El cuerpo de la solicitud debe ser JSON válido.' },
        { status: 400 }
      );
    }

    const parsed = manualPaySchema.safeParse(rawBody);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ??
        'Datos inválidos para registrar el pago manual.';
      return NextResponse.json(
        { error: message.replace(/[-–—]/g, ' ') },
        { status: 400 }
      );
    }

    const { itemIds, method, tipAmount } = parsed.data;
    const uniqueItemIds = Array.from(new Set(itemIds));
    const supabase = createSupabaseServerClient();

    const { data: tableRow, error: tableError } = await supabase
      .from('tables')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (tableError) {
      console.error('Error al consultar mesa:', tableError.message);
      return NextResponse.json(
        { error: 'No se pudo consultar la mesa.' },
        { status: 500 }
      );
    }

    if (!tableRow) {
      return NextResponse.json(
        { error: 'Mesa no encontrada.' },
        { status: 404 }
      );
    }

    await releaseExpiredReservations(supabase, id);

    const { data: itemRows, error: itemsError } = await supabase
      .from('order_items')
      .select('*')
      .in('id', uniqueItemIds)
      .eq('table_id', id);

    if (itemsError) {
      console.error('Error al consultar platillos:', itemsError.message);
      return NextResponse.json(
        { error: 'No se pudieron verificar los platillos.' },
        { status: 500 }
      );
    }

    const items = (itemRows ?? []).map((row) =>
      normalizeOrderItem(row as Record<string, unknown>)
    );

    if (
      items.length !== uniqueItemIds.length ||
      items.some((item) => item.status !== 'available')
    ) {
      return NextResponse.json(
        {
          error:
            'Uno o más platillos ya están siendo pagados o fueron liquidados.',
        },
        { status: 409 }
      );
    }

    const subtotalAmount = roundCurrency(
      items.reduce((sum, item) => sum + item.price, 0)
    );
    const safeTipAmount = roundCurrency(tipAmount);
    const totalAmount = roundCurrency(subtotalAmount + safeTipAmount);
    const nowIso = new Date().toISOString();
    const transactionId = `BPMAN${Date.now().toString(36).toUpperCase()}${randomBytes(2).toString('hex').toUpperCase()}`;

    const { data: insertedPaymentRow, error: paymentError } = await supabase
      .from('payments')
      .insert({
        table_id: id,
        method,
        subtotal_amount: subtotalAmount,
        tip_amount: safeTipAmount,
        total_amount: totalAmount,
        transaction_id: transactionId,
        status: 'paid',
        paid_at: nowIso,
      })
      .select('*')
      .single();

    if (paymentError || !insertedPaymentRow) {
      console.error('Error al registrar pago manual:', paymentError?.message);
      return NextResponse.json(
        { error: 'No se pudo registrar el pago manual.' },
        { status: 500 }
      );
    }

    const payment = normalizePaymentRecord(
      insertedPaymentRow as Record<string, unknown>
    );

    const { data: updatedItems, error: updateItemsError } = await supabase
      .from('order_items')
      .update({
        status: 'paid',
        reserved_until: null,
        payment_id: payment.id,
      })
      .in('id', uniqueItemIds)
      .eq('table_id', id)
      .eq('status', 'available')
      .select('id');

    if (
      updateItemsError ||
      !updatedItems ||
      updatedItems.length !== uniqueItemIds.length
    ) {
      await supabase
        .from('order_items')
        .update({
          status: 'available',
          reserved_until: null,
          payment_id: null,
        })
        .eq('payment_id', payment.id);

      await supabase.from('payments').delete().eq('id', payment.id);

      if (updateItemsError) {
        console.error(
          'Error al actualizar platillos en pago manual:',
          updateItemsError.message
        );
      }

      return NextResponse.json(
        {
          error:
            'Uno o más platillos ya están siendo pagados o fueron liquidados.',
        },
        { status: 409 }
      );
    }

    const tableStatus = await recalculateTableStatus(supabase, id);

    return NextResponse.json({ payment, tableStatus }, { status: 200 });
  } catch (error) {
    console.error(
      'Error inesperado en POST /api/tables/[id]/manual-pay:',
      error
    );
    return NextResponse.json(
      { error: 'Ocurrió un error interno al registrar el pago manual.' },
      { status: 500 }
    );
  }
}
