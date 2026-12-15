const mxnFormatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const mxTimeFormatter = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'America/Mexico_City',
});

const mxDateTimeFormatter = new Intl.DateTimeFormat('es-MX', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'America/Mexico_City',
});

/**
 * Formatea un monto numérico en pesos mexicanos con dos decimales (ej. "$2.00").
 */
export function formatMXN(amount: number): string {
  const safeAmount = Number.isFinite(amount) && Math.abs(amount) >= 0.005 ? amount : 0;
  return mxnFormatter.format(safeAmount);
}

/**
 * Extrae hasta 10 dígitos numéricos de un teléfono mexicano.
 */
export function normalizePhoneMX(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('52')) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

/**
 * Formatea un celular de hasta 10 dígitos separado por espacios ("222 198 4510").
 */
export function formatPhoneMX(raw: string): string {
  const digits = normalizePhoneMX(raw);
  if (digits.length <= 3) {
    return digits;
  }
  if (digits.length <= 6) {
    return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  }
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 10)}`;
}

/**
 * Valida que un número celular mexicano tenga exactamente 10 dígitos.
 */
export function isValidPhoneMX(raw: string): boolean {
  return normalizePhoneMX(raw).length === 10;
}

/**
 * Convierte segundos restantes en formato "m:ss" (ej. "2:00").
 */
export function formatCountdown(secondsRemaining: number): string {
  const clamped = Math.max(0, Math.floor(secondsRemaining));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Calcula los segundos restantes hasta una fecha ISO objetivo.
 */
export function getSecondsRemaining(
  isoTarget: string | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!isoTarget) {
    return 0;
  }
  const targetMs = Date.parse(isoTarget);
  if (Number.isNaN(targetMs)) {
    return 0;
  }
  return Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
}

/**
 * Indica si una reserva temporal de platillo sigue vigente respecto al reloj actual.
 */
export function isReservationActive(
  reservedUntil: string | null | undefined,
  nowMs: number = Date.now()
): boolean {
  return getSecondsRemaining(reservedUntil, nowMs) > 0;
}

/**
 * Formatea una fecha como hora local de México en formato 24h ("19:35").
 */
export function formatTimeMX(isoDate: string | Date): string {
  const date = isoDate instanceof Date ? isoDate : new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return mxTimeFormatter.format(date);
}

/**
 * Formatea una fecha y hora legible en español de México sin guiones.
 */
export function formatDateTimeMX(isoDate: string | Date): string {
  const date = isoDate instanceof Date ? isoDate : new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return mxDateTimeFormatter.format(date).replace(/[-–—]/g, ' ');
}

/**
 * Genera un folio alfanumérico limpio sin guiones para recibos (ej. "BP49A2B1").
 */
export function formatFolio(rawId: string | null | undefined): string {
  if (!rawId) {
    return 'BP000000';
  }
  const clean = rawId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (!clean) {
    return 'BP000000';
  }
  if (clean.startsWith('BP')) {
    return clean.slice(0, 8);
  }
  return `BP${clean.slice(0, 6)}`;
}
