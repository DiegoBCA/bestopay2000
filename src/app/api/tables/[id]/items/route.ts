import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  normalizeOrderItem,
  recalculateTableStatus,
  roundCurrency,
} from '@/lib/pey/client';

export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid('Identificador de mesa inválido.');

const addItemsSchema = z.object({
  items: z
    .array(
      z.object({
        name: z
          .string({ required_error: 'El nombre del platillo es obligatorio.' })
          .trim()
          .min(1, 'El nombre del platillo no puede estar vacío.')
          .max(120, 'El nombre del platillo es demasiado largo.'),
        price: z
          .number({ required_error: 'El precio del platillo es obligatorio.' })
          .positive('El precio debe ser mayor a cero.')
          .max(100000, 'El precio excede el límite permitido.'),
      })
    )
    .min(1, 'Debes enviar al menos un platillo.'),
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

    const parsed = addItemsSchema.safeParse(rawBody);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ??
        'Datos inválidos para agregar platillos.';
      return NextResponse.json(
        { error: message.replace(/[-–—]/g, ' ') },
        { status: 400 }
      );
    }

    const supabase = createSupabaseServerClient();

    const { data: table, error: tableError } = await supabase
      .from('tables')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (tableError) {
      console.error('Error al buscar mesa:', tableError.message);
      return NextResponse.json(
        { error: 'No se pudo consultar la mesa.' },
        { status: 500 }
      );
    }

    if (!table) {
      return NextResponse.json(
        { error: 'Mesa no encontrada.' },
        { status: 404 }
      );
    }

    const rowsToInsert = parsed.data.items.map((item) => ({
      table_id: id,
      name: item.name,
      price: roundCurrency(item.price),
      status: 'available' as const,
    }));

    const { data: insertedRows, error: insertError } = await supabase
      .from('order_items')
      .insert(rowsToInsert)
      .select('*');

    if (insertError || !insertedRows) {
      console.error('Error al insertar platillos:', insertError?.message);
      return NextResponse.json(
        { error: 'No se pudieron agregar los platillos.' },
        { status: 500 }
      );
    }

    await recalculateTableStatus(supabase, id);

    const items = insertedRows.map((row) =>
      normalizeOrderItem(row as Record<string, unknown>)
    );

    return NextResponse.json({ items }, { status: 201 });
  } catch (error) {
    console.error('Error inesperado en POST /api/tables/[id]/items:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error interno al agregar platillos.' },
      { status: 500 }
    );
  }
}
