import 'server-only';

import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import type { ExtractedTicketItem } from '@/types/domain';

export const ALLOWED_TICKET_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export type AllowedTicketMimeType = (typeof ALLOWED_TICKET_MIME_TYPES)[number];

export const MAX_TICKET_IMAGE_BYTES = 5 * 1024 * 1024;

const DATA_URL_PREFIX_REGEX = /^data:image\/[a-zA-Z+]+;base64,/;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

const geminiTicketResponseSchema = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      price: z.number(),
    })
  ),
});

const TICKET_EXTRACTION_PROMPT = [
  'Analiza esta fotografía de un ticket o comanda de restaurante en México.',
  'Extrae únicamente los platillos, bebidas o consumos individuales con su precio unitario en pesos mexicanos.',
  'Reglas obligatorias:',
  '1. Ignora por completo subtotales, totales, IVA, impuestos, descuentos, propinas sugeridas, pagos en efectivo o tarjeta, cambio, RFC, razón social, dirección, teléfonos, fechas, horas, número de mesa, mesero o folios.',
  '2. Si una línea agrupa una cantidad mayor a 1 (por ejemplo "3 Tacos al Pastor $90.00" o "2x Agua Horchata 40"), desglósala en N objetos individuales dentro de items, cada uno con el nombre en singular o limpio y el precio unitario correspondiente (por ejemplo 30.00 o 20.00) para permitir que cada persona pague por separado en la mesa.',
  '3. Si un platillo o concepto no tiene precio legible o su precio es 0 o menor, omítelo.',
  '4. Devuelve nombres limpios en español de México, sin guiones (-, –, —) ni códigos numéricos internos.',
].join('\n');

export class TicketParserError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number = 400) {
    super(message);
    this.name = 'TicketParserError';
    this.statusCode = statusCode;
  }
}

function getSafeErrorMessage(error: unknown): string {
  const rawMessage =
    error instanceof Error ? error.message : 'Error desconocido al procesar la comanda.';
  return rawMessage
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

function normalizeMimeType(mimeType: string): 'image/jpeg' | 'image/png' | 'image/webp' {
  const normalized = mimeType.trim().toLowerCase();
  if (
    !ALLOWED_TICKET_MIME_TYPES.includes(normalized as AllowedTicketMimeType)
  ) {
    throw new TicketParserError(
      'Formato de imagen no compatible. Usa JPG, PNG o WEBP.',
      400
    );
  }
  return normalized === 'image/jpg'
    ? 'image/jpeg'
    : (normalized as 'image/jpeg' | 'image/png' | 'image/webp');
}

function normalizeAndValidateBase64(imageBase64: string): string {
  const cleanBase64 = imageBase64
    .trim()
    .replace(DATA_URL_PREFIX_REGEX, '')
    .replace(/\s+/g, '');

  if (!cleanBase64 || !BASE64_PATTERN.test(cleanBase64)) {
    throw new TicketParserError(
      'La imagen enviada no tiene un formato base64 válido.',
      400
    );
  }

  const byteLength = Buffer.from(cleanBase64, 'base64').byteLength;
  if (byteLength <= 0) {
    throw new TicketParserError('La imagen de la comanda está vacía.', 400);
  }
  if (byteLength > MAX_TICKET_IMAGE_BYTES) {
    throw new TicketParserError(
      'La imagen excede el tamaño máximo permitido de 5 MB.',
      400
    );
  }

  return cleanBase64;
}

function sanitizeExtractedItems(
  rawItems: Array<{ name: string; price: number }>
): ExtractedTicketItem[] {
  const cleaned: ExtractedTicketItem[] = [];

  for (const item of rawItems) {
    const cleanName = item.name
      .replace(/[-–—]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanName) {
      continue;
    }

    if (!Number.isFinite(item.price) || item.price <= 0) {
      continue;
    }

    const roundedPrice =
      Math.round((item.price + Number.EPSILON) * 100) / 100;

    if (!Number.isFinite(roundedPrice) || roundedPrice <= 0) {
      continue;
    }

    cleaned.push({
      name: cleanName,
      price: roundedPrice,
    });
  }

  return cleaned;
}

/**
 * Analiza la imagen de una comanda o ticket con Gemini Vision y devuelve
 * los consumos individuales listos para cargarse en una mesa.
 */
export async function parseTicketImage({
  imageBase64,
  mimeType,
}: {
  imageBase64: string;
  mimeType: string;
}): Promise<ExtractedTicketItem[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new TicketParserError(
      'El servicio de lectura de comandas no está configurado en el servidor.',
      500
    );
  }

  const normalizedMimeType = normalizeMimeType(mimeType);
  const cleanBase64 = normalizeAndValidateBase64(imageBase64);

  const ai = new GoogleGenAI({ apiKey });

  let rawResponseText: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        { text: TICKET_EXTRACTION_PROMPT },
        {
          inlineData: {
            data: cleanBase64,
            mimeType: normalizedMimeType,
          },
        },
      ],
      config: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                },
                required: ['name', 'price'],
              },
            },
          },
          required: ['items'],
        },
      },
    });
    rawResponseText = response.text;
  } catch (error: unknown) {
    console.error(
      '[ticket-parser] Error al invocar el modelo de visión:',
      getSafeErrorMessage(error)
    );
    throw new TicketParserError(
      'No se pudo analizar la imagen de la comanda. Intenta con otra fotografía más nítida.',
      502
    );
  }

  if (!rawResponseText) {
    throw new TicketParserError(
      'No se recibió una respuesta legible al analizar la comanda.',
      502
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawResponseText);
  } catch (error: unknown) {
    console.error(
      '[ticket-parser] Respuesta JSON inválida del modelo:',
      getSafeErrorMessage(error)
    );
    throw new TicketParserError(
      'La lectura de la comanda no devolvió un formato válido.',
      502
    );
  }

  const validated = geminiTicketResponseSchema.safeParse(parsedJson);
  if (!validated.success) {
    console.error(
      '[ticket-parser] Esquema inesperado en respuesta:',
      validated.error.issues.map((issue) => issue.message).join('; ')
    );
    throw new TicketParserError(
      'La lectura de la comanda no tuvo la estructura esperada.',
      502
    );
  }

  return sanitizeExtractedItems(validated.data.items);
}
