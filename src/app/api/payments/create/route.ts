import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { normalizePhoneMX } from '@/lib/format';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  createCodiPushCharge,
  createCodiQrCharge,
  generateNumRef,
  normalizeOrderItem,
  normalizePaymentRecord,
  normalizeTableRecord,
  PeyApiError,
  releaseExpiredReservations,
  roundCurrency,
  sanitizeCodiConcept,
} from '@/lib/pey/client';

export const dynamic = 'force-dynamic';

const createPaymentSchema = z
  .object({
    tableId: z
      .string({ required_error: 'El identificador de mesa es obligatorio.' })
      .uuid('Identificador de mesa inválido.'),
    itemIds: z
      .array(z.string().uuid('Identificador de platillo inválido.'))
      .optional(),
    equalParts: z
      .number()
      .int('Las partes deben ser un número entero.')
      .min(2, 'La división mínima es de 2 partes.')
      .max(10, 'La división máxima es de 10 partes.')
      .optional(),
    tipAmount: z
      .number()
      .min(0, 'La propina no puede ser negativa.')
      .max(50000, 'La propina excede el límite permitido.')
      .default(0),
    method: z.enum(['codi_qr', 'codi_push'], {
      errorMap: () => ({ message: 'Método de pago inválido.' }),
    }),
    payerName: z
      .string()
      .trim()
      .max(80, 'El nombre del pagador es demasiado largo.')
      .optional(),
    phoneNumber: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const hasItems = Array.isArray(data.itemIds) && data.itemIds.length > 0;
    const hasEqualParts = data.equalParts !== undefined;

    if (!hasItems && !hasEqualParts) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Debes seleccionar al menos un platillo o dividir en partes iguales.',
      });
    }

    if (hasItems && hasEqualParts) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Elige platillos específicos o división en partes iguales.',
      });
    }
  });

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'El cuerpo de la solicitud debe ser JSON válido.' },
        { status: 400 }
      );
    }

    const parsed = createPaymentSchema.safeParse(rawBody);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? 'Datos inválidos para crear el cobro.';
      return NextResponse.json(
        { error: message.replace(/[-–—]/g, ' ') },
        { status: 400 }
      );
    }

    const { tableId, itemIds, equalParts, tipAmount, method, payerName, phoneNumber } =
      parsed.data;

    let normalizedPhone = '';
    if (method === 'codi_push') {
      normalizedPhone = normalizePhoneMX(phoneNumber ?? '');
      if (normalizedPhone.length !== 10) {
        return NextResponse.json(
          { error: 'Ingresa un número celular válido de 10 dígitos.' },
          { status: 400 }
        );
      }
    }

    const supabase = createSupabaseServerClient();

    const { data: tableRow, error: tableError } = await supabase
      .from('tables')
      .select('*')
      .eq('id', tableId)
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

    const table = normalizeTableRecord(tableRow as Record<string, unknown>);

    await releaseExpiredReservations(supabase, tableId);

    const uniqueItemIds = itemIds ? Array.from(new Set(itemIds)) : [];
    const isItemMode = uniqueItemIds.length > 0;
    let subtotalAmount = 0;

    if (isItemMode) {
      const { data: itemRows, error: itemsError } = await supabase
        .from('order_items')
        .select('*')
        .in('id', uniqueItemIds)
        .eq('table_id', tableId);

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

      subtotalAmount = roundCurrency(
        items.reduce((sum, item) => sum + item.price, 0)
      );
    } else if (equalParts !== undefined) {
      const [
        { data: allItemRows, error: allItemsError },
        { data: allPaymentRows, error: allPaymentsError },
      ] = await Promise.all([
        supabase.from('order_items').select('*').eq('table_id', tableId),
        supabase.from('payments').select('*').eq('table_id', tableId),
      ]);

      if (allItemsError || allPaymentsError) {
        console.error(
          'Error al consultar cuenta para división:',
          allItemsError?.message ?? allPaymentsError?.message
        );
        return NextResponse.json(
          { error: 'No se pudo calcular el saldo de la mesa.' },
          { status: 500 }
        );
      }

      const allItems = (allItemRows ?? []).map((row) =>
        normalizeOrderItem(row as Record<string, unknown>)
      );
      const allPayments = (allPaymentRows ?? []).map((row) =>
        normalizePaymentRecord(row as Record<string, unknown>)
      );

      const totalBill = roundCurrency(
        allItems.reduce((sum, item) => sum + item.price, 0)
      );
      const paidPayments = allPayments.filter((p) => p.status === 'paid');
      const paidPaymentsSubtotal = paidPayments.reduce(
        (sum, p) => sum + p.subtotal_amount,
        0
      );
      const unlinkedPaidItemsTotal = allItems
        .filter((item) => item.status === 'paid' && item.payment_id === null)
        .reduce((sum, item) => sum + item.price, 0);
      const paidTotal = Math.min(
        totalBill,
        roundCurrency(paidPaymentsSubtotal + unlinkedPaidItemsTotal)
      );
      const remainingUnpaidBill = Math.max(
        0,
        roundCurrency(totalBill - paidTotal)
      );

      const reservedItems = allItems.filter(
        (item) => item.status === 'reserved' && item.payment_id !== null
      );
      const reservedPaymentIds = new Set(
        reservedItems.map((item) => item.payment_id as string)
      );
      const reservedItemsSubtotal = roundCurrency(
        reservedItems.reduce((sum, item) => sum + item.price, 0)
      );

      const pendingEqualPayments = allPayments.filter(
        (p) => p.status === 'pending' && !reservedPaymentIds.has(p.id)
      );
      const pendingEqualSubtotal = roundCurrency(
        pendingEqualPayments.reduce((sum, p) => sum + p.subtotal_amount, 0)
      );

      const availablePool = roundCurrency(
        remainingUnpaidBill - reservedItemsSubtotal - pendingEqualSubtotal
      );

      if (availablePool <= 0.005) {
        return NextResponse.json(
          {
            error:
              'La cuenta ya está cubierta o siendo liquidada en este momento.',
          },
          { status: 409 }
        );
      }

      const linkedPaymentIds = new Set(
        allItems
          .filter((item) => item.payment_id !== null)
          .map((item) => item.payment_id as string)
      );
      const paidEqualPaymentsCount = paidPayments.filter(
        (p) => !linkedPaymentIds.has(p.id)
      ).length;
      const activeOrPaidEqualCount =
        paidEqualPaymentsCount + pendingEqualPayments.length;
      const remainingParts = Math.max(1, equalParts - activeOrPaidEqualCount);

      const remainingCents = Math.round(availablePool * 100);
      const partCents =
        remainingParts === 1
          ? remainingCents
          : Math.min(
              remainingCents,
              Math.max(1, Math.round(remainingCents / remainingParts))
            );

      subtotalAmount = roundCurrency(partCents / 100);
    }

    const safeTipAmount = roundCurrency(tipAmount);
    const totalAmount = roundCurrency(subtotalAmount + safeTipAmount);

    if (totalAmount <= 0) {
      return NextResponse.json(
        { error: 'El monto total del cobro debe ser mayor a cero.' },
        { status: 400 }
      );
    }

    const expiresAt = new Date(Date.now() + 360 * 1000).toISOString();
    let numRef = generateNumRef();
    let insertedPaymentRow: Record<string, unknown> | null = null;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const { data: createdRow, error: createPaymentError } = await supabase
        .from('payments')
        .insert({
          table_id: tableId,
          payer_name: payerName && payerName.length > 0 ? payerName : null,
          method,
          subtotal_amount: subtotalAmount,
          tip_amount: safeTipAmount,
          total_amount: totalAmount,
          num_ref: numRef,
          status: 'pending',
        })
        .select('*')
        .single();

      if (!createPaymentError && createdRow) {
        insertedPaymentRow = createdRow as Record<string, unknown>;
        break;
      }

      if (createPaymentError?.code === '23505' && attempt === 0) {
        numRef = generateNumRef();
        continue;
      }

      console.error(
        'Error al registrar intento de pago:',
        createPaymentError?.message
      );
      return NextResponse.json(
        { error: 'No se pudo iniciar el registro de pago.' },
        { status: 500 }
      );
    }

    if (!insertedPaymentRow) {
      return NextResponse.json(
        { error: 'No se pudo iniciar el registro de pago.' },
        { status: 500 }
      );
    }

    let payment = normalizePaymentRecord(insertedPaymentRow);

    if (isItemMode) {
      const { data: reservedRows, error: reserveError } = await supabase
        .from('order_items')
        .update({
          status: 'reserved',
          reserved_until: expiresAt,
          payment_id: payment.id,
        })
        .in('id', uniqueItemIds)
        .eq('table_id', tableId)
        .eq('status', 'available')
        .select('id');

      if (
        reserveError ||
        !reservedRows ||
        reservedRows.length !== uniqueItemIds.length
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

        if (reserveError) {
          console.error('Error al reservar platillos:', reserveError.message);
        }

        return NextResponse.json(
          {
            error:
              'Uno o más platillos ya están siendo pagados o fueron liquidados.',
          },
          { status: 409 }
        );
      }
    }

    const rawConcept = table.table_number.toLowerCase().includes('mesa')
      ? `${table.table_number} BestoPay`
      : `Mesa ${table.table_number} BestoPay`;
    const concept = sanitizeCodiConcept(rawConcept);

    try {
      let peyCodiId: string | null = null;
      let qrString: string | null = null;
      let qrImageBase64: string | null = null;

      if (method === 'codi_qr') {
        const qrResult = await createCodiQrCharge({
          amount: totalAmount,
          concept,
          expiration: 360,
          numRef,
        });
        peyCodiId = qrResult.peyCodiId;
        qrString = qrResult.qrString;
        qrImageBase64 = qrResult.qrImageBase64;
      } else {
        const pushResult = await createCodiPushCharge({
          phoneNumber: normalizedPhone,
          amount: totalAmount,
          concept,
          expiration: 360,
          numRef,
        });
        peyCodiId = pushResult.peyCodiId;
      }

      if (peyCodiId) {
        const { data: updatedPaymentRow, error: updatePaymentError } =
          await supabase
            .from('payments')
            .update({ pey_codi_id: peyCodiId })
            .eq('id', payment.id)
            .select('*')
            .single();

        if (!updatePaymentError && updatedPaymentRow) {
          payment = normalizePaymentRecord(
            updatedPaymentRow as Record<string, unknown>
          );
        } else {
          payment = { ...payment, pey_codi_id: peyCodiId };
        }
      }

      return NextResponse.json(
        {
          payment,
          codi: {
            qrString,
            qrImageBase64,
            expiresAt,
          },
        },
        { status: 201 }
      );
    } catch (peyError) {
      if (isItemMode) {
        await supabase
          .from('order_items')
          .update({
            status: 'available',
            reserved_until: null,
            payment_id: null,
          })
          .eq('payment_id', payment.id);
      }

      await supabase
        .from('payments')
        .update({ status: 'failed' })
        .eq('id', payment.id);

      const errorSummary =
        peyError instanceof PeyApiError
          ? `status ${peyError.statusCode}: ${peyError.message}`
          : 'Error de comunicación con proveedor de pagos';
      console.error('Error al generar cobro CoDi:', errorSummary);

      return NextResponse.json(
        {
          error:
            'No se pudo generar el cobro en este momento. Intenta de nuevo.',
        },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error('Error inesperado en POST /api/payments/create:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error interno al crear el cobro.' },
      { status: 500 }
    );
  }
}
