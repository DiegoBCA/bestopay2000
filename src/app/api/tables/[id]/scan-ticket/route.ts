import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ALLOWED_TICKET_MIME_TYPES,
  MAX_TICKET_IMAGE_BYTES,
  TicketParserError,
  parseTicketImage,
} from '@/lib/ai/ticket-parser';
import type { ScanTicketResponse } from '@/types/domain';

export const dynamic = 'force-dynamic';

const DATA_URL_PREFIX_REGEX = /^data:image\/[a-zA-Z+]+;base64,/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

const jsonScanTicketSchema = z.object({
  imageBase64: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']),
});

function isAllowedMimeType(mimeType: string): boolean {
  return (ALLOWED_TICKET_MIME_TYPES as readonly string[]).includes(mimeType);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<ScanTicketResponse | { error: string }>> {
  const { id } = await params;
  if (!id || id.trim().length === 0) {
    return NextResponse.json(
      { error: 'Falta el identificador de la mesa.' },
      { status: 400 }
    );
  }

  const contentType = (req.headers.get('content-type') ?? '').toLowerCase();

  let imageBase64 = '';
  let mimeType = '';

  if (contentType.includes('multipart/form-data')) {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch (error: unknown) {
      console.error(
        '[scan-ticket] Error al leer formulario multipart:',
        error instanceof Error ? error.message : 'Error desconocido'
      );
      return NextResponse.json(
        { error: 'No se pudo leer el formulario con la imagen.' },
        { status: 400 }
      );
    }

    const fileEntry = formData.get('file');
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: 'No se encontró una imagen válida en el campo file.' },
        { status: 400 }
      );
    }

    if (fileEntry.size <= 0) {
      return NextResponse.json(
        { error: 'La imagen de la comanda está vacía.' },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_TICKET_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'La imagen excede el tamaño máximo permitido de 5 MB.' },
        { status: 400 }
      );
    }

    const normalizedFileType = fileEntry.type.trim().toLowerCase();
    if (!isAllowedMimeType(normalizedFileType)) {
      return NextResponse.json(
        { error: 'Formato de imagen no compatible. Usa JPG, PNG o WEBP.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    imageBase64 = Buffer.from(arrayBuffer).toString('base64');
    mimeType = normalizedFileType;
  } else if (contentType.includes('application/json')) {
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch (error: unknown) {
      console.error(
        '[scan-ticket] Error al parsear cuerpo JSON:',
        error instanceof Error ? error.message : 'Error desconocido'
      );
      return NextResponse.json(
        { error: 'El cuerpo JSON de la solicitud no es válido.' },
        { status: 400 }
      );
    }

    const parsedBody = jsonScanTicketSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        {
          error:
            'Los datos enviados no son válidos. Incluye imageBase64 y un mimeType compatible.',
        },
        { status: 400 }
      );
    }

    const cleanBase64 = parsedBody.data.imageBase64
      .trim()
      .replace(DATA_URL_PREFIX_REGEX, '')
      .replace(/\s+/g, '');

    if (!cleanBase64 || !BASE64_PATTERN.test(cleanBase64)) {
      return NextResponse.json(
        { error: 'La imagen enviada no tiene un formato base64 válido.' },
        { status: 400 }
      );
    }

    const decodedByteLength = Buffer.from(cleanBase64, 'base64').byteLength;
    if (decodedByteLength <= 0) {
      return NextResponse.json(
        { error: 'La imagen de la comanda está vacía.' },
        { status: 400 }
      );
    }

    if (decodedByteLength > MAX_TICKET_IMAGE_BYTES) {
      return NextResponse.json(
        { error: 'La imagen excede el tamaño máximo permitido de 5 MB.' },
        { status: 400 }
      );
    }

    imageBase64 = cleanBase64;
    mimeType = parsedBody.data.mimeType;
  } else {
    return NextResponse.json(
      {
        error:
          'Tipo de contenido no compatible. Envía la imagen como archivo o en formato JSON.',
      },
      { status: 400 }
    );
  }

  try {
    const extractedItems = await parseTicketImage({ imageBase64, mimeType });
    return NextResponse.json<ScanTicketResponse>(
      { extractedItems },
      { status: 200 }
    );
  } catch (error: unknown) {
    if (error instanceof TicketParserError) {
      console.error('[scan-ticket] Error en análisis de comanda:', {
        tableId: id,
        statusCode: error.statusCode,
        message: error.message,
      });
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    console.error('[scan-ticket] Error inesperado al escanear comanda:', {
      tableId: id,
      message: error instanceof Error ? error.message : 'Error desconocido',
    });
    return NextResponse.json(
      {
        error:
          'Ocurrió un error al analizar la comanda. Intenta de nuevo con otra fotografía.',
      },
      { status: 500 }
    );
  }
}
