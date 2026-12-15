import 'server-only';

import { Webhook, WebhookVerificationError } from 'standardwebhooks';
import { z } from 'zod';

export class PeyWebhookVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PeyWebhookVerificationError';
  }
}

export const peyWebhookPayloadSchema = z.object({
  type: z.string(),
  transactionId: z.string().min(1),
  codiQrId: z.string().optional(),
  codiPnId: z.string().optional(),
  numRef: z
    .union([z.string(), z.number()])
    .transform((v) => String(v))
    .optional(),
  amount: z.number().optional(),
  datePaid: z.number().optional(),
});

export type PeyWebhookPayload = z.infer<typeof peyWebhookPayloadSchema>;

export function verifyPeyWebhook(
  rawBody: string,
  headers: Headers
): PeyWebhookPayload {
  const secret = process.env.PEY_WEBHOOK_SECRET;
  if (!secret) {
    throw new PeyWebhookVerificationError(
      'Configuración de webhook incompleta en el servidor.'
    );
  }

  const webhookId = headers.get('webhook-id');
  const webhookTimestamp = headers.get('webhook-timestamp');
  const webhookSignature = headers.get('webhook-signature');

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    throw new PeyWebhookVerificationError(
      'Encabezados de verificación faltantes.'
    );
  }

  let verified: unknown;
  try {
    const wh = new Webhook(secret);
    verified = wh.verify(rawBody, {
      'webhook-id': webhookId,
      'webhook-timestamp': webhookTimestamp,
      'webhook-signature': webhookSignature,
    });
  } catch (error) {
    if (error instanceof WebhookVerificationError) {
      throw new PeyWebhookVerificationError('Firma de webhook inválida.');
    }
    throw new PeyWebhookVerificationError('No se pudo verificar el webhook.');
  }

  const parsed = peyWebhookPayloadSchema.safeParse(verified);
  if (!parsed.success) {
    throw new PeyWebhookVerificationError(
      'Estructura de carga útil de webhook inválida.'
    );
  }

  return parsed.data;
}

export function isPeyPaymentConfirmedEvent(type: string): boolean {
  return (
    type === 'codi.qr.payment_received' || type === 'codi.pn.payment_received'
  );
}
