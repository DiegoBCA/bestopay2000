'use client';

import { useEffect, useState } from 'react';
import { Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui';
import { formatMXN } from '@/lib/format';
import type { OrderItem } from '@/types/domain';

export interface SplitItemModalProps {
  item: OrderItem | null;
  onClose: () => void;
  onSplitSuccess: () => Promise<void> | void;
}

const SPLIT_OPTIONS = [2, 3, 4, 5, 6, 7, 8] as const;

export function SplitItemModal({
  item,
  onClose,
  onSplitSuccess,
}: SplitItemModalProps) {
  const [parts, setParts] = useState<number>(2);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!item) {
      return;
    }
    setParts(2);
    setErrorMessage(null);
    setIsSubmitting(false);
  }, [item]);

  useEffect(() => {
    if (!item) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, isSubmitting, onClose]);

  if (!item) {
    return null;
  }

  const totalCents = Math.round(item.price * 100);
  const canSplitCurrent = totalCents >= parts;
  const baseCents = Math.floor(totalCents / parts);
  const lastCents = totalCents - baseCents * (parts - 1);
  const hasCentAdjustment = lastCents !== baseCents;

  async function handleConfirmSplit() {
    if (!item || isSubmitting || !canSplitCurrent) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/items/${item.id}/split`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ parts }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        const message =
          (payload.error ?? 'No se pudo dividir el platillo.').replace(
            /[-–—]/g,
            ' '
          );
        setErrorMessage(message);
        if (response.status === 409) {
          await onSplitSuccess();
        }
        return;
      }

      toast.success(`Platillo dividido en ${parts} partes`);
      await onSplitSuccess();
      onClose();
    } catch {
      setErrorMessage('Error de conexión al dividir el platillo. Intenta de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-bp-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="split-modal-title"
      onClick={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[#E4E4E7] bg-white p-5 animate-bp-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="split-modal-title"
              className="font-heading text-lg font-semibold text-[#09090B] tracking-tight"
            >
              Dividir platillo
            </h2>
            <p className="mt-1 text-sm text-[#52525B] break-words">
              {item.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!isSubmitting) {
                onClose();
              }
            }}
            aria-label="Cerrar ventana"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-[#52525B] transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between border-y border-[#E4E4E7] py-3">
          <span className="text-sm text-[#52525B]">Precio original</span>
          <span className="font-mono tabular-nums text-base font-semibold text-[#09090B]">
            {formatMXN(item.price)}
          </span>
        </div>

        <div className="mt-4">
          <p className="text-sm font-medium text-[#09090B]">
            ¿Entre cuántas personas se divide?
          </p>
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {SPLIT_OPTIONS.map((option) => {
              const isSelected = parts === option;
              const isOptionDisabled = totalCents < option || isSubmitting;

              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={isSelected}
                  disabled={isOptionDisabled}
                  onClick={() => setParts(option)}
                  className={`min-h-[44px] rounded-lg border font-mono tabular-nums text-sm font-semibold transition-[background-color,border-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 disabled:opacity-40 disabled:pointer-events-none ${
                    isSelected
                      ? 'border-[#09090B] bg-[#09090B] text-white'
                      : 'border-[#E4E4E7] bg-white text-[#09090B] [@media(hover:hover)]:hover:bg-[#F4F4F5]'
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 rounded-lg bg-[#F4F4F5] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm text-[#52525B]">
              <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Cada persona paga</span>
            </span>
            <span className="font-mono tabular-nums text-base font-semibold text-[#09090B]">
              {formatMXN(baseCents / 100)}
            </span>
          </div>
          {hasCentAdjustment ? (
            <p className="mt-1.5 text-xs text-[#52525B]">
              {parts - 1} partes de{' '}
              <span className="font-mono tabular-nums">
                {formatMXN(baseCents / 100)}
              </span>{' '}
              y 1 parte de{' '}
              <span className="font-mono tabular-nums">
                {formatMXN(lastCents / 100)}
              </span>
            </p>
          ) : null}
        </div>

        {errorMessage ? (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#DC2626]"
          >
            {errorMessage}
          </p>
        ) : null}

        <div className="mt-5 flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={handleConfirmSplit}
            isLoading={isSubmitting}
            disabled={!canSplitCurrent}
            className="flex-1"
          >
            Dividir en {parts}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default SplitItemModal;
