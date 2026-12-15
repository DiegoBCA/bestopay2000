'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  QrCode,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import {
  formatCountdown,
  formatFolio,
  formatMXN,
  formatPhoneMX,
  getSecondsRemaining,
  isValidPhoneMX,
  normalizePhoneMX,
} from '@/lib/format';
import type {
  CodiChargePayload,
  CreatePaymentRequest,
  CreatePaymentResponse,
  PaymentRecord,
} from '@/types/domain';

const PHONE_STORAGE_KEY = 'bestopay_phone_mx';

type PaymentTab = 'codi_push' | 'codi_qr';

export interface PaymentSheetProps {
  open: boolean;
  onClose: () => void;
  tableId: string;
  tableNumber: string;
  mode: 'items' | 'equal';
  selectedItemIds: string[];
  equalParts: number;
  subtotalAmount: number;
  tipAmount: number;
  activePayment: PaymentRecord | null;
  onPaymentCreated: (payment: PaymentRecord) => void;
  onConflictRefresh: () => Promise<void> | void;
  onClearActivePayment: () => void;
}

function normalizeQrImageSrc(raw: string | null): string | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
}

export function PaymentSheet({
  open,
  onClose,
  tableId,
  tableNumber,
  mode,
  selectedItemIds,
  equalParts,
  subtotalAmount,
  tipAmount,
  activePayment,
  onPaymentCreated,
  onConflictRefresh,
  onClearActivePayment,
}: PaymentSheetProps) {
  const [activeTab, setActiveTab] = useState<PaymentTab>('codi_push');
  const [phoneInput, setPhoneInput] = useState<string>('');
  const [payerName, setPayerName] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [codiPayload, setCodiPayload] = useState<CodiChargePayload | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const qrCanvasWrapperRef = useRef<HTMLDivElement | null>(null);
  const qrAutoTriggeredRef = useRef<boolean>(false);

  const totalAmount = Math.round((subtotalAmount + tipAmount) * 100) / 100;

  useEffect(() => {
    try {
      const savedPhone = window.localStorage.getItem(PHONE_STORAGE_KEY);
      if (savedPhone) {
        setPhoneInput(formatPhoneMX(savedPhone));
      }
    } catch {
      // Sin almacenamiento disponible
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setErrorMessage(null);
      setIsSubmitting(false);
      qrAutoTriggeredRef.current = false;
      if (!activePayment) {
        setCodiPayload(null);
      }
      return;
    }
    setNowMs(Date.now());
  }, [open, activePayment]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isSubmitting, onClose]);

  const effectiveExpiresAt =
    codiPayload?.expiresAt ??
    (activePayment?.status === 'pending'
      ? new Date(Date.parse(activePayment.created_at) + 360 * 1000).toISOString()
      : null);

  useEffect(() => {
    if (!open || !effectiveExpiresAt) {
      return;
    }
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [open, effectiveExpiresAt]);

  const submitCharge = useCallback(
    async (method: PaymentTab) => {
      if (isSubmitting) {
        return;
      }

      if (method === 'codi_push' && !isValidPhoneMX(phoneInput)) {
        setErrorMessage('Ingresa un número celular válido de 10 dígitos.');
        return;
      }

      setIsSubmitting(true);
      setErrorMessage(null);

      const cleanPhone = normalizePhoneMX(phoneInput);
      if (method === 'codi_push') {
        try {
          window.localStorage.setItem(PHONE_STORAGE_KEY, cleanPhone);
        } catch {
          // Sin almacenamiento disponible
        }
      }

      const bodyPayload: CreatePaymentRequest = {
        tableId,
        tipAmount,
        method,
        ...(mode === 'items' ? { itemIds: selectedItemIds } : { equalParts }),
        ...(payerName.trim().length > 0 ? { payerName: payerName.trim() } : {}),
        ...(method === 'codi_push' ? { phoneNumber: cleanPhone } : {}),
      };

      try {
        const response = await fetch('/api/payments/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        });

        const data = (await response.json().catch(() => ({}))) as
          | CreatePaymentResponse
          | { error?: string };

        if (!response.ok || !('payment' in data)) {
          const rawError =
            'error' in data && typeof data.error === 'string'
              ? data.error
              : 'No se pudo generar el cobro. Intenta de nuevo.';
          setErrorMessage(rawError.replace(/[-–—]/g, ' '));
          if (response.status === 409) {
            await onConflictRefresh();
          }
          return;
        }

        setCodiPayload(data.codi);
        setNowMs(Date.now());
        onPaymentCreated(data.payment);

        if (method === 'codi_push') {
          toast.success('Solicitud enviada a tu banco');
        }
      } catch {
        setErrorMessage('Error de conexión al generar el cobro. Intenta de nuevo.');
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      equalParts,
      isSubmitting,
      mode,
      onConflictRefresh,
      onPaymentCreated,
      payerName,
      phoneInput,
      selectedItemIds,
      tableId,
      tipAmount,
    ]
  );

  useEffect(() => {
    if (
      open &&
      activeTab === 'codi_qr' &&
      !activePayment &&
      !codiPayload &&
      !isSubmitting &&
      !qrAutoTriggeredRef.current
    ) {
      qrAutoTriggeredRef.current = true;
      void submitCharge('codi_qr');
    }
  }, [open, activeTab, activePayment, codiPayload, isSubmitting, submitCharge]);

  if (!open) {
    return null;
  }

  const secondsRemaining = effectiveExpiresAt
    ? getSecondsRemaining(effectiveExpiresAt, nowMs)
    : 0;
  const hasPendingCharge =
    activePayment !== null && activePayment.status === 'pending';
  const isChargeExpired =
    hasPendingCharge && effectiveExpiresAt !== null && secondsRemaining <= 0;

  const normalizedQrImage = normalizeQrImageSrc(codiPayload?.qrImageBase64 ?? null);
  const qrStringValue = codiPayload?.qrString ?? null;

  function handlePhoneChange(raw: string) {
    const formatted = formatPhoneMX(raw);
    setPhoneInput(formatted);
    setErrorMessage(null);
  }

  function handleTabSwitch(nextTab: PaymentTab) {
    if (isSubmitting || (hasPendingCharge && !isChargeExpired)) {
      return;
    }
    setErrorMessage(null);
    setActiveTab(nextTab);
    if (nextTab === 'codi_push') {
      qrAutoTriggeredRef.current = false;
    }
  }

  function handleDownloadQr() {
    let dataUrl: string | null = normalizedQrImage;

    if (!dataUrl && qrCanvasWrapperRef.current) {
      const canvas = qrCanvasWrapperRef.current.querySelector('canvas');
      if (canvas) {
        dataUrl = canvas.toDataURL('image/png');
      }
    }

    if (!dataUrl) {
      toast.error('No se encontró la imagen del código QR');
      return;
    }

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = 'bestopay_qr.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Código QR guardado');
  }

  function handleRetryExpired() {
    onClearActivePayment();
    setCodiPayload(null);
    setErrorMessage(null);
    qrAutoTriggeredRef.current = false;
    if (activeTab === 'codi_qr') {
      qrAutoTriggeredRef.current = true;
      void submitCharge('codi_qr');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 animate-bp-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-sheet-title"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-t-2xl border-t border-[#E4E4E7] bg-white px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] animate-bp-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7]" aria-hidden="true" />

        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="payment-sheet-title"
              className="font-heading text-lg font-semibold text-[#09090B] tracking-tight"
            >
              Pago directo bancario
            </h2>
            <p className="mt-0.5 text-sm text-[#52525B]">
              {tableNumber} · Total{' '}
              <span className="font-mono tabular-nums font-semibold text-[#09090B]">
                {formatMXN(
                  hasPendingCharge && activePayment
                    ? activePayment.total_amount
                    : totalAmount
                )}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) {
                onClose();
              }
            }}
            aria-label="Cerrar panel de pago"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#52525B] transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div
          className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#F4F4F5] p-1"
          role="tablist"
          aria-label="Método de cobro"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'codi_push'}
            disabled={isSubmitting || (hasPendingCharge && !isChargeExpired && activeTab !== 'codi_push')}
            onClick={() => handleTabSwitch('codi_push')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 disabled:opacity-50 ${
              activeTab === 'codi_push'
                ? 'border border-[#E4E4E7] bg-white text-[#09090B]'
                : 'text-[#52525B] [@media(hover:hover)]:hover:text-[#09090B]'
            }`}
          >
            <Smartphone className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Notificación al celular</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'codi_qr'}
            disabled={isSubmitting || (hasPendingCharge && !isChargeExpired && activeTab !== 'codi_qr')}
            onClick={() => handleTabSwitch('codi_qr')}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm font-medium transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 disabled:opacity-50 ${
              activeTab === 'codi_qr'
                ? 'border border-[#E4E4E7] bg-white text-[#09090B]'
                : 'text-[#52525B] [@media(hover:hover)]:hover:text-[#09090B]'
            }`}
          >
            <QrCode className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Código QR</span>
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm font-medium text-[#DC2626]"
          >
            {errorMessage}
          </div>
        ) : null}

        {activeTab === 'codi_push' ? (
          hasPendingCharge && activePayment?.method === 'codi_push' ? (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl bg-[#FAFAFA] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#09090B]">
                    <CheckCircle2
                      className="h-4 w-4 text-[#16A34A] shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Solicitud enviada a tu celular</span>
                  </span>
                  <span
                    className={`font-mono tabular-nums text-sm font-semibold ${
                      isChargeExpired ? 'text-[#DC2626]' : 'text-[#09090B]'
                    }`}
                  >
                    {formatCountdown(secondsRemaining)}
                  </span>
                </div>

                <p className="mt-2 text-sm text-[#52525B]">
                  Abre la notificación de tu aplicación bancaria y autoriza el pago por{' '}
                  <span className="font-mono tabular-nums font-medium text-[#09090B]">
                    {formatMXN(activePayment.total_amount)}
                  </span>{' '}
                  dentro de los 6 minutos de vigencia.
                </p>

                <div className="mt-4 divide-y divide-[#E4E4E7] border-t border-[#E4E4E7] text-sm">
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#52525B]">Folio de seguimiento</span>
                    <span className="font-mono tabular-nums font-medium text-[#09090B]">
                      {formatFolio(activePayment.num_ref ?? activePayment.id)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="text-[#52525B]">Estado</span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EAB308] bg-[#FEFCE8] px-2.5 py-0.5 text-xs font-medium text-[#A16207]">
                      <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {isChargeExpired
                          ? 'Tiempo agotado'
                          : 'Esperando autorización en tu banco'}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {isChargeExpired ? (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={handleRetryExpired}
                >
                  Generar nueva solicitud
                </Button>
              ) : null}
            </div>
          ) : (
            <form
              className="mt-5 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submitCharge('codi_push');
              }}
            >
              <div>
                <label
                  htmlFor="bestopay-phone"
                  className="block text-sm font-medium text-[#09090B]"
                >
                  Número celular de 10 dígitos
                </label>
                <input
                  id="bestopay-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="222 198 4510"
                  value={phoneInput}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 font-mono tabular-nums text-base text-[#09090B] placeholder:text-[#71717A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#09090B]"
                />
              </div>

              <div>
                <label
                  htmlFor="bestopay-payer"
                  className="block text-sm font-medium text-[#09090B]"
                >
                  Tu nombre opcional
                </label>
                <input
                  id="bestopay-payer"
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  placeholder="Ej. Ana García"
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 text-base text-[#09090B] placeholder:text-[#71717A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#09090B]"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                isLoading={isSubmitting}
                disabled={!isValidPhoneMX(phoneInput) || totalAmount <= 0}
              >
                Enviar solicitud de cobro
              </Button>
            </form>
          )
        ) : (
          <div className="mt-5">
            {isSubmitting && !codiPayload ? (
              <div className="flex flex-col items-center rounded-xl bg-[#FAFAFA] p-6">
                <div className="h-[220px] w-[220px] rounded-lg bg-[#F4F4F5] animate-pulse" />
                <div className="mt-4 h-4 w-40 rounded bg-[#F4F4F5] animate-pulse" />
                <div className="mt-2 h-3 w-52 rounded bg-[#F4F4F5] animate-pulse" />
              </div>
            ) : codiPayload && (normalizedQrImage || qrStringValue) ? (
              <div className="space-y-4">
                <div className="flex flex-col items-center rounded-xl bg-[#FAFAFA] p-5">
                  <div ref={qrCanvasWrapperRef} className="rounded-lg bg-white p-2">
                    {normalizedQrImage ? (
                      <img
                        src={normalizedQrImage}
                        alt="Código QR bancario para pago"
                        width={220}
                        height={220}
                        className="h-[220px] w-[220px] object-contain"
                      />
                    ) : qrStringValue ? (
                      <QRCodeCanvas
                        value={qrStringValue}
                        size={220}
                        marginSize={2}
                      />
                    ) : null}
                  </div>

                  <p className="mt-3 text-center text-xs text-[#52525B]">
                    Guarda el código o escanéalo en tu app bancaria dentro de los 6 minutos de vigencia.
                  </p>

                  <div className="mt-4 flex w-full items-center justify-between border-t border-[#E4E4E7] pt-3 text-sm">
                    <span className="text-[#52525B]">Vigencia del código</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isChargeExpired ? 'text-[#DC2626]' : 'text-[#09090B]'
                      }`}
                    >
                      {formatCountdown(secondsRemaining)}
                    </span>
                  </div>

                  <div className="mt-2 flex w-full items-center justify-between text-sm">
                    <span className="text-[#52525B]">Estado</span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EAB308] bg-[#FEFCE8] px-2.5 py-0.5 text-xs font-medium text-[#A16207]">
                      <Clock className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {isChargeExpired
                          ? 'Código expirado'
                          : 'Esperando autorización en tu banco'}
                      </span>
                    </span>
                  </div>
                </div>

                {isChargeExpired ? (
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    onClick={handleRetryExpired}
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Generar nuevo código QR</span>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    onClick={handleDownloadQr}
                    className="min-h-[48px]"
                  >
                    <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Guardar QR para mi banco</span>
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-[#FAFAFA] p-5 text-center">
                <p className="text-sm text-[#52525B]">
                  No pudimos mostrar el código QR en este momento.
                </p>
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={() => {
                    qrAutoTriggeredRef.current = true;
                    void submitCharge('codi_qr');
                  }}
                  isLoading={isSubmitting}
                  className="mt-4"
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Reintentar código QR</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PaymentSheet;
