import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  normalizeOrderItem,
  releaseExpiredReservations,
} from '@/lib/pey/client';

export const dynamic = 'force-dynamic';

const uuidSchema = z.string().uuid('Identificador de platillo inválido.');

const splitSchema = z.object({
  parts: z
    .number({ required_error: 'Debes indicar en cuántas partes dividir.' })
    .int('El número de partes debe ser un entero.')
    .min(2, 'La división mínima es en 2 partes.')
    .max(8, 'La división máxima es en 8 partes.'),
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
        { error: 'Identificador de platillo inválido.' },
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

    const parsed = splitSchema.safeParse(rawBody);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ??
        'Datos inválidos para dividir el platillo.';
      return NextResponse.json(
        { error: message.replace(/[-–—]/g, ' ') },
        { status: 400 }
      );
    }

    const { parts } = parsed.data;
    const supabase = createSupabaseServerClient();

    const { data: initialRow, error: fetchError } = await supabase
      .from('order_items')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      console.error('Error al consultar platillo:', fetchError.message);
      return NextResponse.json(
        { error: 'No se pudo consultar el platillo.' },
        { status: 500 }
      );
    }

    if (!initialRow) {
      return NextResponse.json(
        { error: 'Platillo no encontrado.' },
        { status: 404 }
      );
    }

    const initialItem = normalizeOrderItem(initialRow as Record<string, unknown>);
    await releaseExpiredReservations(supabase, initialItem.table_id);

    const { data: currentRow, error: refetchError } = await supabase
      .from('order_items')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (refetchError) {
      console.error('Error al revalidar platillo:', refetchError.message);
      return NextResponse.json(
        { error: 'No se pudo validar el estado del platillo.' },
        { status: 500 }
      );
    }

    if (!currentRow) {
      return NextResponse.json(
        { error: 'El platillo ya no se encuentra disponible.' },
        { status: 409 }
      );
    }

    const item = normalizeOrderItem(currentRow as Record<string, unknown>);
    if (item.status !== 'available') {
      return NextResponse.json(
        { error: 'El platillo ya está siendo pagado o fue liquidado.' },
        { status: 409 }
      );
    }

    const totalCents = Math.round(item.price * 100);
    if (totalCents < parts) {
      return NextResponse.json(
        {
          error:
            'El precio del platillo es insuficiente para dividirse en tantas partes.',
        },
        { status: 400 }
      );
    }

    const baseCents = Math.floor(totalCents / parts);
    const lastCents = totalCents - baseCents * (parts - 1);

    const { data: deletedRows, error: deleteError } = await supabase
      .from('order_items')
      .delete()
      .eq('id', id)
      .eq('status', 'available')
      .select('id');

    if (deleteError) {
      console.error('Error al dividir platillo:', deleteError.message);
      return NextResponse.json(
        { error: 'No se pudo dividir el platillo.' },
        { status: 500 }
      );
    }

    if (!deletedRows || deletedRows.length === 0) {
      return NextResponse.json(
        { error: 'El platillo ya está siendo pagado o fue liquidado.' },
        { status: 409 }
      );
    }

    const cleanBaseName =
      item.name.replace(/[-–—]+/g, ' ').replace(/\s+/g, ' ').trim() ||
      'Platillo';

    const newRows = Array.from({ length: parts }, (_, index) => {
      const cents = index === parts - 1 ? lastCents : baseCents;
      return {
        table_id: item.table_id,
        name: `${cleanBaseName} (${index + 1}/${parts})`,
        price: cents / 100,
        status: 'available' as const,
      };
    });

    const { data: insertedRows, error: insertError } = await supabase
      .from('order_items')
      .insert(newRows)
      .select('*');

    if (insertError || !insertedRows) {
      console.error(
        'Error al insertar fracciones de platillo:',
        insertError?.message
      );
      return NextResponse.json(
        { error: 'No se pudieron crear las partes divididas del platillo.' },
        { status: 500 }
      );
    }

    const createdItems = insertedRows.map((row) =>
      normalizeOrderItem(row as Record<string, unknown>)
    );

    return NextResponse.json({ createdItems }, { status: 200 });
  } catch (error) {
    console.error('Error inesperado en POST /api/items/[id]/split:', error);
    return NextResponse.json(
      { error: 'Ocurrió un error interno al dividir el platillo.' },
      { status: 500 }
    );
  }
}
