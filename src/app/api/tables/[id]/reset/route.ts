import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  buildTableSummary,
  normalizeOrderItem,
  normalizeTableRecord,
  roundCurrency,
} from '@/lib/pey/client';
import type { OrderItem } from '@/types/domain';

export const dynamic = 'force-dynamic';

const resetBodySchema = z.object({
  empty: z.boolean().optional(),
  items: z
    .array(
      z.object({
        name: z
          .string()
          .trim()
          .min(1, 'El nombre del platillo no puede estar vacío.')
          .max(120, 'El nombre del platillo es demasiado largo.'),
        price: z
          .number()
          .positive('El precio debe ser mayor a cero.')
          .max(100000, 'El precio excede el límite permitido.'),
      })
    )
    .optional(),
});

const DEFAULT_INITIAL_ITEMS: ReadonlyArray<{ name: string; price: number }> = [
  { name: 'Orden de Tacos al Pastor', price: 2.0 },
  { name: 'Agua de Horchata 1L', price: 1.0 },
  { name: 'Guacamole al Centro', price: 3.0 },
  { name: 'Gringa de Sirloin', price: 2.0 },
];

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;

    let bodyInput: z.infer<typeof resetBodySchema> = {};
    const rawText = await req.text();
    if (rawText.trim().length > 0) {
      let rawJson: unknown;
      try {
        rawJson = JSON.parse(rawText);
      } catch {
        return NextResponse.json(
          { error: 'El cuerpo de la solicitud debe ser JSON válido.' },
          { status: 400 }
        );
      }

      const parsed = resetBodySchema.safeParse(rawJson);
      if (!parsed.success) {
        const message =
          parsed.error.issues[0]?.message ??
          'Datos inválidos para reiniciar la mesa.';
        return NextResponse.json(
          { error: message.replace(/[-–—]/g, ' ') },
          { status: 400 }
        );
      }
      bodyInput = parsed.data;
    }

    const supabase = createSupabaseServerClient();
    const isUuid = z.string().uuid().safeParse(id).success;

    const { data: existingTable, error: lookupError } = await supabase
      .from('tables')
      .select('*')
      .eq(isUuid ? 'id' : 'qr_slug', id)
      .maybeSingle();

    if (lookupError) {
      console.error('Error al buscar mesa para reinicio:', lookupError.message);
      return NextResponse.json(
        { error: 'No se pudo consultar la mesa.' },
        { status: 500 }
      );
    }

    if (!existingTable) {
      return NextResponse.json(
        { error: 'Mesa no encontrada.' },
        { status: 404 }
      );
    }

    const tableId = String((existingTable as Record<string, unknown>).id);

    const { error: deleteItemsError } = await supabase
      .from('order_items')
      .delete()
      .eq('table_id', tableId);

    if (deleteItemsError) {
      console.error('Error al borrar platillos:', deleteItemsError.message);
      return NextResponse.json(
        { error: 'No se pudieron limpiar los platillos de la mesa.' },
        { status: 500 }
      );
    }

    const { error: deletePaymentsError } = await supabase
      .from('payments')
      .delete()
      .eq('table_id', tableId);

    if (deletePaymentsError) {
      console.error('Error al borrar pagos:', deletePaymentsError.message);
      return NextResponse.json(
        { error: 'No se pudieron limpiar los pagos de la mesa.' },
        { status: 500 }
      );
    }

    const { data: updatedTableRow, error: updateTableError } = await supabase
      .from('tables')
      .update({
        status: 'open',
        closed_at: null,
      })
      .eq('id', tableId)
      .select('*')
      .single();

    if (updateTableError || !updatedTableRow) {
      console.error('Error al actualizar mesa:', updateTableError?.message);
      return NextResponse.json(
        { error: 'No se pudo actualizar el estado de la mesa.' },
        { status: 500 }
      );
    }

    let insertedItems: OrderItem[] = [];
    if (!bodyInput.empty) {
      const seedItems =
        bodyInput.items && bodyInput.items.length > 0
          ? bodyInput.items
          : DEFAULT_INITIAL_ITEMS;

      const rowsToInsert = seedItems.map((item) => ({
        table_id: tableId,
        name: item.name,
        price: roundCurrency(item.price),
        status: 'available' as const,
      }));

      const { data: rawInsertedItems, error: insertError } = await supabase
        .from('order_items')
        .insert(rowsToInsert)
        .select('*')
        .order('created_at', { ascending: true });

      if (insertError || !rawInsertedItems) {
        console.error(
          'Error al insertar platillos iniciales:',
          insertError?.message
        );
        return NextResponse.json(
          { error: 'No se pudieron crear los platillos iniciales de la mesa.' },
          { status: 500 }
        );
      }

      insertedItems = rawInsertedItems.map((row) =>
        normalizeOrderItem(row as Record<string, unknown>)
      );
    }

    const summary = buildTableSummary(
      normalizeTableRecord(updatedTableRow as Record<string, unknown>),
      insertedItems,
      []
    );

    return NextResponse.json({ table: summary }, { status: 200 });
  } catch (error) {
    console.error('Error inesperado en POST /api/tables/[id]/reset:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error interno al reiniciar la mesa.' },
      { status: 500 }
    );
  }
}
