'use client';

import * as React from 'react';
import Link from 'next/link';
import { Copy, Download, ExternalLink, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toast } from 'sonner';

import { Button } from '@/components/ui';
import type { TableSummary } from '@/types/domain';

export interface TableQrModalProps {
  table: TableSummary | null;
  onClose: () => void;
}

export function TableQrModal({ table, onClose }: TableQrModalProps) {
  const qrContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [origin] = React.useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : ''
  );

  React.useEffect(() => {
    if (!table) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [table, onClose]);

  if (!table) {
    return null;
  }

  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL;
  const baseUrl =
    configuredAppUrl && !configuredAppUrl.includes('tu-app.vercel.app')
      ? configuredAppUrl.replace(/\/$/, '')
      : origin;
  const tableUrl = `${baseUrl}/mesa/${table.qr_slug}`;

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(tableUrl);
      toast.success('Enlace copiado al portapapeles');
    } catch {
      toast.error('No se pudo copiar el enlace');
    }
  }

  function handleDownloadQr() {
    if (!table) {
      return;
    }
    const canvas = qrContainerRef.current?.querySelector('canvas');
    if (!canvas) {
      toast.error('No se pudo generar la imagen QR');
      return;
    }

    try {
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `qr_${table.qr_slug}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('Código QR descargado');
    } catch {
      toast.error('No se pudo descargar el código QR');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 animate-bp-fade"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm bg-white border border-[#E4E4E7] rounded-xl p-6 space-y-5 animate-bp-modal"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="qr-modal-title"
              className="font-heading text-xl font-semibold text-[#09090B] tracking-tight"
            >
              {table.table_number}
            </h2>
            <p className="mt-1 text-sm text-[#52525B]">
              Escanea el código para abrir la cuenta desde el celular
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar código QR"
            onClick={onClose}
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>

        <div
          ref={qrContainerRef}
          className="flex items-center justify-center rounded-xl bg-[#FAFAFA] p-5"
        >
          <QRCodeCanvas
            value={tableUrl}
            size={220}
            marginSize={2}
            bgColor="#FFFFFF"
            fgColor="#09090B"
          />
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void handleCopyLink()}
            >
              <Copy
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Copiar enlace
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleDownloadQr}
            >
              <Download
                className="h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Descargar QR
            </Button>
          </div>

          <Link
            href={`/mesa/${table.qr_slug}`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] px-4 py-2 text-sm font-medium text-[#09090B] min-h-[44px] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#E4E4E7]"
          >
            <ExternalLink
              className="h-4 w-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            Abrir vista de comensal
          </Link>
        </div>
      </div>
    </div>
  );
}

export default TableQrModal;
