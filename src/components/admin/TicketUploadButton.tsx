'use client';

import * as React from 'react';
import { Camera, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui';
import type { ExtractedTicketItem, ScanTicketResponse } from '@/types/domain';

export interface TicketUploadButtonProps {
  tableId: string;
  onItemsAdded: () => void;
}

interface EditableTicketItem {
  id: string;
  name: string;
  price: string;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function TicketUploadButton({
  tableId,
  onItemsAdded,
}: TicketUploadButtonProps) {
  const inputId = React.useId();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isScanning, setIsScanning] = React.useState(false);
  const [isAdding, setIsAdding] = React.useState(false);
  const [draftItems, setDraftItems] = React.useState<EditableTicketItem[]>([]);
  const [scanNotice, setScanNotice] = React.useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      toast.error('La imagen supera el límite permitido de 5 MB');
      event.target.value = '';
      return;
    }

    setIsScanning(true);
    setScanNotice(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/tables/${tableId}/scan-ticket`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        let message = 'No se pudo leer la comanda';
        try {
          const data = (await res.json()) as { error?: string };
          if (typeof data.error === 'string' && data.error.trim()) {
            message = data.error.replace(/[-–—]/g, ' ');
          }
        } catch {
          // Conserva el mensaje general
        }
        setScanNotice(message);
        toast.error(message);
        return;
      }

      const payload = (await res.json()) as ScanTicketResponse;
      const extracted: ExtractedTicketItem[] = Array.isArray(payload.extractedItems)
        ? payload.extractedItems
        : [];

      if (extracted.length === 0) {
        const emptyMessage =
          'No se encontraron platillos con precio legible. Toma una foto más nítida o agrégalos manualmente.';
        setScanNotice(emptyMessage);
        toast.info('Sin platillos legibles en la fotografía');
        return;
      }

      setDraftItems(
        extracted.map((item, index) => ({
          id: `${Date.now()}_${index}`,
          name: item.name,
          price: Number.isFinite(item.price) ? item.price.toFixed(2) : '0.00',
        }))
      );
      toast.success(`Se detectaron ${extracted.length} platillos`);
    } catch {
      const offlineMessage = 'Sin conexión para escanear la comanda';
      setScanNotice(offlineMessage);
      toast.error(offlineMessage);
    } finally {
      setIsScanning(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function handleUpdateItem(id: string, field: 'name' | 'price', value: string) {
    setDraftItems((current) =>
      current.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  }

  function handleRemoveItem(id: string) {
    setDraftItems((current) => current.filter((item) => item.id !== id));
  }

  function handleAddEmptyRow() {
    setDraftItems((current) => [
      ...current,
      { id: `${Date.now()}_${current.length}`, name: '', price: '' },
    ]);
  }

  async function handleConfirmAdd() {
    const validItems: Array<{ name: string; price: number }> = [];

    for (const row of draftItems) {
      const trimmedName = row.name.trim();
      const parsedPrice = Number.parseFloat(row.price);
      if (!trimmedName || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
        toast.error('Revisa que todos los platillos tengan nombre y precio válido');
        return;
      }
      validItems.push({
        name: trimmedName,
        price: Math.round(parsedPrice * 100) / 100,
      });
    }

    if (validItems.length === 0) {
      setDraftItems([]);
      return;
    }

    setIsAdding(true);
    try {
      const res = await fetch(`/api/tables/${tableId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: validItems }),
      });

      if (!res.ok) {
        let message = 'No se pudieron agregar los platillos';
        try {
          const data = (await res.json()) as { error?: string };
          if (typeof data.error === 'string' && data.error.trim()) {
            message = data.error.replace(/[-–—]/g, ' ');
          }
        } catch {
          // Conserva el mensaje general
        }
        toast.error(message);
        return;
      }

      setDraftItems([]);
      onItemsAdded();
      toast.success(`${validItems.length} platillos agregados a la cuenta`);
    } catch {
      toast.error('Sin conexión para guardar los platillos');
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className={draftItems.length > 0 || scanNotice ? 'w-full space-y-3' : 'inline-flex'}>
      <div>
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          disabled={isScanning || isAdding}
          onChange={(event) => void handleFileChange(event)}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          aria-disabled={isScanning || isAdding}
          className={[
            'inline-flex items-center justify-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-4 py-2 text-sm font-medium text-[#09090B] min-h-[44px] cursor-pointer select-none',
            'transition-[transform,background-color,opacity] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100',
            '[@media(hover:hover)]:hover:bg-[#F4F4F5]',
            'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-[#09090B] peer-focus-visible:outline-offset-2',
            isScanning || isAdding ? 'opacity-50 pointer-events-none' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {isScanning ? (
            <Loader2
              className="h-4 w-4 animate-spin shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <Camera
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>{isScanning ? 'Escaneando comanda' : 'Escanear comanda'}</span>
        </label>
      </div>

      {scanNotice && draftItems.length === 0 ? (
        <div
          role="status"
          className="rounded-xl border border-[#EAB308] bg-[#FEFCE8] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-[#A16207]"
        >
          <span>{scanNotice}</span>
          <button
            type="button"
            onClick={() => setScanNotice(null)}
            className="min-h-[44px] px-2 font-semibold underline underline-offset-2 shrink-0"
          >
            Entendido
          </button>
        </div>
      ) : null}

      {draftItems.length > 0 ? (
        <div className="border-t border-[#E4E4E7] pt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-[#09090B]">
              Platillos detectados para confirmar
            </p>
            <span className="text-xs font-mono tabular-nums text-[#71717A]">
              {draftItems.length} renglones
            </span>
          </div>

          <div className="divide-y divide-[#E4E4E7]">
            {draftItems.map((item, index) => {
              const nameInputId = `${inputId}_name_${index}`;
              const priceInputId = `${inputId}_price_${index}`;

              return (
                <div
                  key={item.id}
                  className="py-3 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-2 items-end"
                >
                  <div className="sm:col-span-6">
                    <label
                      htmlFor={nameInputId}
                      className="block text-xs font-medium text-[#52525B] mb-1"
                    >
                      Platillo
                    </label>
                    <input
                      id={nameInputId}
                      type="text"
                      value={item.name}
                      onChange={(event) =>
                        handleUpdateItem(item.id, 'name', event.target.value)
                      }
                      className="min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor={priceInputId}
                      className="block text-xs font-medium text-[#52525B] mb-1"
                    >
                      Precio
                    </label>
                    <input
                      id={priceInputId}
                      type="number"
                      step="0.01"
                      min="0.01"
                      inputMode="decimal"
                      value={item.price}
                      onChange={(event) =>
                        handleUpdateItem(item.id, 'price', event.target.value)
                      }
                      className="min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#09090B]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Quitar platillo"
                      disabled={isAdding}
                      onClick={() => handleRemoveItem(item.id)}
                    >
                      <Trash2
                        className="h-4 w-4 text-[#52525B]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isAdding}
              onClick={() => void handleConfirmAdd()}
            >
              Agregar a la cuenta
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isAdding}
              onClick={handleAddEmptyRow}
            >
              <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Agregar renglón
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isAdding}
              onClick={() => setDraftItems([])}
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default TicketUploadButton;
