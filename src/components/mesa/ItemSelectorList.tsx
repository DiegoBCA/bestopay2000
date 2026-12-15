'use client';

import { Check, Clock, Users } from 'lucide-react';
import {
  formatCountdown,
  formatMXN,
  getSecondsRemaining,
  isReservationActive,
} from '@/lib/format';
import type { OrderItem } from '@/types/domain';

export interface ItemSelectorListProps {
  items: OrderItem[];
  selectedIds: string[];
  onToggleItem: (itemId: string) => void;
  onSplitClick: (item: OrderItem) => void;
  nowMs: number;
}

export function ItemSelectorList({
  items,
  selectedIds,
  onToggleItem,
  onSplitClick,
  nowMs,
}: ItemSelectorListProps) {
  const selectedSet = new Set(selectedIds);

  return (
    <div
      className="bg-white border border-[#E4E4E7] rounded-xl divide-y divide-[#E4E4E7]"
      role="group"
      aria-label="Platillos de la mesa"
    >
      {items.map((item) => {
        const reservationActive =
          item.status === 'reserved' &&
          isReservationActive(item.reserved_until, nowMs);

        if (item.status === 'paid') {
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5 opacity-60"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#16A34A] bg-[#F0FDF4] text-[#15803D]"
                  aria-hidden="true"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-[#71717A] line-through break-words">
                  {item.name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono tabular-nums text-sm text-[#71717A]">
                  {formatMXN(item.price)}
                </span>
                <span className="inline-flex items-center rounded-md border border-[#16A34A] bg-[#F0FDF4] px-2 py-0.5 text-xs font-medium text-[#15803D]">
                  Pagado
                </span>
              </div>
            </div>
          );
        }

        if (reservationActive) {
          const remainingSeconds = getSecondsRemaining(item.reserved_until, nowMs);
          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5 bg-[#FEFCE8]/40"
              aria-disabled="true"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#EAB308] bg-[#FEFCE8] text-[#A16207]"
                  aria-hidden="true"
                >
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#09090B] break-words">
                    {item.name}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#A16207]">
                    <span>Pagándose ahora</span>
                    <span className="font-mono tabular-nums">
                      {formatCountdown(remainingSeconds)}
                    </span>
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono tabular-nums text-sm font-medium text-[#52525B]">
                {formatMXN(item.price)}
              </span>
            </div>
          );
        }

        const isSelected = selectedSet.has(item.id);
        const canSplit = Math.round(item.price * 100) >= 2;

        return (
          <div
            key={item.id}
            className={`px-4 py-3 transition-colors duration-120 ease-out ${
              isSelected ? 'bg-[#F4F4F5]/70' : 'bg-white'
            }`}
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              onClick={() => onToggleItem(item.id)}
              className="flex w-full min-h-[44px] items-center justify-between gap-3 text-left select-none transition-transform duration-120 ease-out active:scale-[0.99] motion-reduce:active:scale-100"
            >
              <span className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-[background-color,border-color,transform] duration-120 ease-out ${
                    isSelected
                      ? 'border-[#09090B] bg-[#09090B] text-white'
                      : 'border-[#D4D4D8] bg-white text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1 text-sm font-medium text-[#09090B] leading-snug break-words">
                  {item.name}
                </span>
              </span>
              <span className="shrink-0 font-mono tabular-nums text-sm font-semibold text-[#09090B]">
                {formatMXN(item.price)}
              </span>
            </button>

            {canSplit ? (
              <div className="mt-1 pl-8">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSplitClick(item);
                  }}
                  className="relative inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F4F4F5] px-3 text-xs font-medium text-[#09090B] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#E4E4E7] before:content-[''] before:absolute before:-inset-y-1 before:inset-x-0"
                >
                  <Users className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Dividir platillo</span>
                </button>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export default ItemSelectorList;
