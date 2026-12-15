'use client';

import { useEffect, useState } from 'react';
import { formatMXN } from '@/lib/format';

export interface TipSelectorProps {
  subtotal: number;
  tipAmount: number;
  onTipChange: (tipAmount: number) => void;
}

type TipPreset = '0' | '10' | '15' | 'custom';

const PRESET_PERCENTAGES: ReadonlyArray<{
  key: Exclude<TipPreset, 'custom'>;
  label: string;
  rate: number;
}> = [
  { key: '0', label: '0%', rate: 0 },
  { key: '10', label: '10%', rate: 0.1 },
  { key: '15', label: '15%', rate: 0.15 },
];

function roundTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function TipSelector({
  subtotal,
  tipAmount,
  onTipChange,
}: TipSelectorProps) {
  const [selectedPreset, setSelectedPreset] = useState<TipPreset>('0');
  const [customInput, setCustomInput] = useState<string>('');

  useEffect(() => {
    if (selectedPreset === 'custom') {
      return;
    }
    const rate =
      selectedPreset === '10' ? 0.1 : selectedPreset === '15' ? 0.15 : 0;
    const nextTip = roundTwoDecimals(subtotal * rate);
    if (Math.abs(nextTip - tipAmount) > 0.001) {
      onTipChange(nextTip);
    }
  }, [subtotal, selectedPreset, tipAmount, onTipChange]);

  function handleSelectPreset(preset: Exclude<TipPreset, 'custom'>, rate: number) {
    setSelectedPreset(preset);
    onTipChange(roundTwoDecimals(subtotal * rate));
  }

  function handleSelectCustom() {
    setSelectedPreset('custom');
    if (customInput.trim() === '' && tipAmount > 0) {
      setCustomInput(tipAmount.toFixed(2));
    }
  }

  function handleCustomInputChange(rawValue: string) {
    setCustomInput(rawValue);
    if (rawValue.trim() === '') {
      onTipChange(0);
      return;
    }
    const parsed = Number.parseFloat(rawValue);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onTipChange(roundTwoDecimals(parsed));
    }
  }

  return (
    <section aria-labelledby="tip-selector-heading" className="mt-6">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="tip-selector-heading"
          className="font-heading text-sm font-semibold text-[#09090B]"
        >
          Propina opcional
        </h2>
        <span className="font-mono tabular-nums text-sm font-medium text-[#52525B]">
          {formatMXN(tipAmount)}
        </span>
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-2">
        {PRESET_PERCENTAGES.map((preset) => {
          const isActive = selectedPreset === preset.key;
          return (
            <button
              key={preset.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleSelectPreset(preset.key, preset.rate)}
              className={`min-h-[44px] rounded-lg border font-mono tabular-nums text-sm font-medium transition-[background-color,border-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
                isActive
                  ? 'border-[#09090B] bg-[#09090B] text-white'
                  : 'border-[#E4E4E7] bg-white text-[#09090B] [@media(hover:hover)]:hover:bg-[#F4F4F5]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={selectedPreset === 'custom'}
          onClick={handleSelectCustom}
          className={`min-h-[44px] rounded-lg border text-sm font-medium transition-[background-color,border-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 ${
            selectedPreset === 'custom'
              ? 'border-[#09090B] bg-[#09090B] text-white'
              : 'border-[#E4E4E7] bg-white text-[#09090B] [@media(hover:hover)]:hover:bg-[#F4F4F5]'
          }`}
        >
          Otro
        </button>
      </div>

      {selectedPreset === 'custom' ? (
        <div className="mt-3 rounded-xl border border-[#E4E4E7] bg-white p-3.5">
          <label
            htmlFor="bestopay-custom-tip"
            className="block text-xs font-medium text-[#52525B]"
          >
            Propina personalizada en pesos
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className="font-mono text-base font-medium text-[#71717A]"
              aria-hidden="true"
            >
              $
            </span>
            <input
              id="bestopay-custom-tip"
              type="number"
              min="0"
              step="0.50"
              inputMode="decimal"
              placeholder="0.00"
              value={customInput}
              onChange={(e) => handleCustomInputChange(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 font-mono tabular-nums text-base text-[#09090B] placeholder:text-[#71717A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#09090B]"
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}

export default TipSelector;
