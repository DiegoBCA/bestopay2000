import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  buildTableSummary,
  normalizeOrderItem,
  normalizePaymentRecord,
  normalizeTableRecord,
  releaseExpiredReservations,
} from '@/lib/pey/client';
import type { OrderItem, PaymentRecord } from '@/types/domain';

export const dynamic = 'force-dynamic';

const createTableSchema = z.object({
  restaurantId: z.string().uuid('Identificador de restaurante inválido.').optional(),
  tableNumber: z
    .string({ required_error: 'El nombre de la mesa es obligatorio.' })
    .trim()
    .min(1, 'El nombre de la mesa no puede estar vacío.')
    .max(60, 'El nombre de la mesa es demasiado largo.'),
});

function buildTableSlug(tableNumber: string): string {
  const slug = tableNumber
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || 'mesa';
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const slug = req.nextUrl.searchParams.get('slug')?.trim() || null;
    const supabase = createSupabaseServerClient();

    let tablesQuery = supabase
      .from('tables')
      .select('*')
      .order('created_at', { ascending: false });

    if (slug) {
      tablesQuery = tablesQuery.eq('qr_slug', slug);
    }

    const { data: rawTables, error: tablesError } = await tablesQuery;
    if (tablesError) {
      console.error('Error al consultar mesas:', tablesError.message);
      return NextResponse.json(
        { error: 'No se pudieron consultar las mesas.' },
        { status: 500 }
      );
    }

    const tables = (rawTables ?? []).map((row) =>
      normalizeTableRecord(row as Record<string, unknown>)
    );

    if (tables.length === 0) {
      return NextResponse.json({ tables: [] }, { status: 200 });
    }

    if (slug && tables.length === 1) {
      await releaseExpiredReservations(supabase, tables[0].id);
    } else {
      await releaseExpiredReservations(supabase);
    }

    const tableIds = tables.map((t) => t.id);

    const [
      { data: rawItems, error: itemsError },
      { data: rawPayments, error: paymentsError },
    ] = await Promise.all([
      supabase
        .from('order_items')
        .select('*')
        .in('table_id', tableIds)
        .order('created_at', { ascending: true }),
      supabase
        .from('payments')
        .select('*')
        .in('table_id', tableIds)
        .order('created_at', { ascending: false }),
    ]);

    if (itemsError) {
      console.error('Error al consultar platillos:', itemsError.message);
      return NextResponse.json(
        { error: 'No se pudieron consultar los platillos.' },
        { status: 500 }
      );
    }

    if (paymentsError) {
      console.error('Error al consultar pagos:', paymentsError.message);
      return NextResponse.json(
        { error: 'No se pudieron consultar los pagos.' },
        { status: 500 }
      );
    }

    const itemsByTable = new Map<string, OrderItem[]>();
    for (const row of rawItems ?? []) {
      const item = normalizeOrderItem(row as Record<string, unknown>);
      const list = itemsByTable.get(item.table_id) ?? [];
      list.push(item);
      itemsByTable.set(item.table_id, list);
    }

    const paymentsByTable = new Map<string, PaymentRecord[]>();
    for (const row of rawPayments ?? []) {
      const payment = normalizePaymentRecord(row as Record<string, unknown>);
      const list = paymentsByTable.get(payment.table_id) ?? [];
      list.push(payment);
      paymentsByTable.set(payment.table_id, list);
    }

    const summaries = tables.map((table) =>
      buildTableSummary(
        table,
        itemsByTable.get(table.id) ?? [],
        paymentsByTable.get(table.id) ?? []
      )
    );

    return NextResponse.json({ tables: summaries }, { status: 200 });
  } catch (error) {
    console.error('Error inesperado en GET /api/tables:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error interno al consultar las mesas.' },
      { status: 500 }
    );
  }
}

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

    const parsed = createTableSchema.safeParse(rawBody);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? 'Datos inválidos para crear la mesa.';
      return NextResponse.json(
        { error: message.replace(/[-–—]/g, ' ') },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServerClient();
    let restaurantId = parsed.data.restaurantId;

    if (!restaurantId) {
      const { data: firstRestaurant, error: restaurantError } = await supabase
        .from('restaurants')
        .select('id')
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (restaurantError) {
        console.error('Error al buscar restaurante:', restaurantError.message);
        return NextResponse.json(
          { error: 'No se pudo consultar el restaurante.' },
          { status: 500 }
        );
      }

      if (!firstRestaurant) {
        return NextResponse.json(
          { error: 'No se encontró un restaurante configurado.' },
          { status: 404 }
        );
      }

      restaurantId = String((firstRestaurant as Record<string, unknown>).id);
    }

    const qrSlug = buildTableSlug(parsed.data.tableNumber);

    const { data: existingTable, error: lookupError } = await supabase
      .from('tables')
      .select('*')
      .eq('qr_slug', qrSlug)
      .maybeSingle();

    if (lookupError) {
      console.error('Error al verificar mesa existente:', lookupError.message);
      return NextResponse.json(
        { error: 'No se pudo verificar la mesa solicitada.' },
        { status: 500 }
      );
    }

    if (existingTable) {
      const existingId = String((existingTable as Record<string, unknown>).id);

      const { error: deleteItemsError } = await supabase
        .from('order_items')
        .delete()
        .eq('table_id', existingId);
      if (deleteItemsError) {
        console.error(
          'Error al limpiar platillos de mesa:',
          deleteItemsError.message
        );
        return NextResponse.json(
          { error: 'No se pudieron limpiar los platillos de la mesa.' },
          { status: 500 }
        );
      }

      const { error: deletePaymentsError } = await supabase
        .from('payments')
        .delete()
        .eq('table_id', existingId);
      if (deletePaymentsError) {
        console.error(
          'Error al limpiar pagos de mesa:',
          deletePaymentsError.message
        );
        return NextResponse.json(
          { error: 'No se pudieron limpiar los pagos de la mesa.' },
          { status: 500 }
        );
      }

      const { data: updatedTable, error: updateError } = await supabase
        .from('tables')
        .update({
          table_number: parsed.data.tableNumber,
          status: 'open',
          closed_at: null,
        })
        .eq('id', existingId)
        .select('*')
        .single();

      if (updateError || !updatedTable) {
        console.error(
          'Error al reiniciar mesa existente:',
          updateError?.message
        );
        return NextResponse.json(
          { error: 'No se pudo reiniciar la mesa.' },
          { status: 500 }
        );
      }

      return NextResponse.json(
        { table: normalizeTableRecord(updatedTable as Record<string, unknown>) },
        { status: 201 }
      );
    }

    const { data: insertedTable, error: insertError } = await supabase
      .from('tables')
      .insert({
        restaurant_id: restaurantId,
        table_number: parsed.data.tableNumber,
        qr_slug: qrSlug,
        status: 'open',
      })
      .select('*')
      .single();

    if (insertError || !insertedTable) {
      console.error('Error al insertar mesa:', insertError?.message);
      return NextResponse.json(
        { error: 'No se pudo crear la mesa.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { table: normalizeTableRecord(insertedTable as Record<string, unknown>) },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error inesperado en POST /api/tables:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error interno al crear la mesa.' },
      { status: 500 }
    );
  }
}
