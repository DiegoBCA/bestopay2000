'use client';

import * as React from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui';
import { formatMXN } from '@/lib/format';

export interface QuickAddMenuProps {
  tableId: string;
  onItemsAdded: () => void;
}

const FREQUENT_ITEMS: ReadonlyArray<{ name: string; price: number }> = [
  { name: 'Orden de Tacos al Pastor', price: 2.0 },
  { name: 'Agua de Horchata 1L', price: 1.0 },
  { name: 'Guacamole al Centro', price: 3.0 },
  { name: 'Gringa de Sirloin', price: 2.0 },
  { name: 'Refresco de Vidrio', price: 1.5 },
  { name: 'Quesadilla de Chicharrón', price: 2.0 },
];

export function QuickAddMenu({ tableId, onItemsAdded }: QuickAddMenuProps) {
  const [addingQuickName, setAddingQuickName] = React.useState<string | null>(null);
  const [customName, setCustomName] = React.useState('');
  const [customPrice, setCustomPrice] = React.useState('');
  const [isSubmittingCustom, setIsSubmittingCustom] = React.useState(false);

  async function postItems(items: Array<{ name: string; price: number }>): Promise<boolean> {
    const res = await fetch(`/api/tables/${tableId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });

    if (!res.ok) {
      let message = 'No se pudo agregar el platillo';
      try {
        const data = (await res.json()) as { error?: string };
        if (typeof data.error === 'string' && data.error.trim()) {
          message = data.error.replace(/[-–—]/g, ' ');
        }
      } catch {
        // Mantiene el mensaje general cuando la respuesta no es JSON
      }
      toast.error(message);
      return false;
    }

    onItemsAdded();
    return true;
  }

  async function handleQuickAdd(item: { name: string; price: number }) {
    if (addingQuickName) {
      return;
    }
    setAddingQuickName(item.name);
    try {
      const ok = await postItems([item]);
      if (ok) {
        toast.success(`${item.name} agregado`);
      }
    } catch {
      toast.error('Sin conexión para agregar platillo');
    } finally {
      setAddingQuickName(null);
    }
  }

  async function handleCustomSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = customName.trim();
    const parsedPrice = Number.parseFloat(customPrice);

    if (!trimmedName) {
      toast.error('Escribe el nombre del platillo');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      toast.error('Ingresa un precio mayor a cero');
      return;
    }

    const roundedPrice = Math.round(parsedPrice * 100) / 100;
    setIsSubmittingCustom(true);
    try {
      const ok = await postItems([{ name: trimmedName, price: roundedPrice }]);
      if (ok) {
        setCustomName('');
        setCustomPrice('');
        toast.success(`${trimmedName} agregado`);
      }
    } catch {
      toast.error('Sin conexión para agregar platillo');
    } finally {
      setIsSubmittingCustom(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {FREQUENT_ITEMS.map((item) => {
          const isBusy = addingQuickName === item.name;
          return (
            <button
              key={item.name}
              type="button"
              disabled={Boolean(addingQuickName)}
              onClick={() => void handleQuickAdd(item)}
              className="flex items-center justify-between gap-2 min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-left transition-[transform,background-color,border-color,opacity] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] disabled:opacity-50 disabled:pointer-events-none"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Plus
                  className="h-4 w-4 shrink-0 text-[#52525B]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-[#09090B] truncate">
                  {isBusy ? 'Agregando' : item.name}
                </span>
              </span>
              <span className="text-xs font-mono tabular-nums font-medium text-[#52525B] shrink-0">
                {formatMXN(item.price)}
              </span>
            </button>
          );
        })}
      </div>

      <form
        onSubmit={(event) => void handleCustomSubmit(event)}
        className="border-t border-[#E4E4E7] pt-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="custom-item-name"
              className="block text-xs font-medium text-[#52525B] mb-1.5"
            >
              Platillo
            </label>
            <input
              id="custom-item-name"
              type="text"
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
              placeholder="Tacos de carnitas"
              maxLength={80}
              className="min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm text-[#09090B] placeholder:text-[#71717A]"
            />
          </div>
          <div>
            <label
              htmlFor="custom-item-price"
              className="block text-xs font-medium text-[#52525B] mb-1.5"
            >
              Precio
            </label>
            <input
              id="custom-item-price"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              value={customPrice}
              onChange={(event) => setCustomPrice(event.target.value)}
              placeholder="2.00"
              className="min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#09090B] placeholder:text-[#71717A]"
            />
          </div>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          fullWidth
          isLoading={isSubmittingCustom}
        >
          Agregar a la cuenta
        </Button>
      </form>
    </div>
  );
}

export default QuickAddMenu;
