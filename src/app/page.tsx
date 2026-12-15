import Link from 'next/link';
import { ArrowRight, LayoutGrid, QrCode } from 'lucide-react';

export default function HomePage() {
  return (
    <main className="max-w-3xl mx-auto px-6 py-12 min-h-dvh bg-[#FAFAFA] flex flex-col justify-center">
      <header className="mb-8">
        <p className="text-xs font-medium uppercase tracking-wider text-[#71717A] mb-2">
          La Esquina del Taco
        </p>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#09090B] tracking-tight">
          BestoPay
        </h1>
        <p className="mt-2 text-base text-[#52525B]">
          Pago en mesa sin esperas ni comisiones
        </p>
      </header>

      <nav
        aria-label="Accesos principales"
        className="bg-white border border-[#E4E4E7] rounded-xl divide-y divide-[#E4E4E7] overflow-hidden"
      >
        <Link
          href="/admin"
          className="group flex items-center justify-between gap-4 p-5 sm:p-6 min-h-[76px] transition-[background-color,transform] duration-120 ease-out active:scale-[0.99] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
        >
          <div className="flex items-start gap-4 min-w-0">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#09090B] text-white">
              <LayoutGrid
                className="h-5 w-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-semibold text-[#09090B] tracking-tight">
                Panel de mesas
              </h2>
              <p className="mt-0.5 text-sm text-[#52525B]">
                Control en vivo de cuentas, cobros y alertas para meseros y caja
              </p>
            </div>
          </div>
          <ArrowRight
            className="h-5 w-5 shrink-0 text-[#71717A] transition-transform duration-120 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5 [@media(hover:hover)]:group-hover:text-[#09090B]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </Link>

        <Link
          href="/mesa/mesa-4"
          className="group flex items-center justify-between gap-4 p-5 sm:p-6 min-h-[76px] transition-[background-color,transform] duration-120 ease-out active:scale-[0.99] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
        >
          <div className="flex items-start gap-4 min-w-0">
            <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#09090B] border border-[#E4E4E7]">
              <QrCode
                className="h-5 w-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <h2 className="font-heading text-lg font-semibold text-[#09090B] tracking-tight">
                Vista de mesa
              </h2>
              <p className="mt-0.5 text-sm text-[#52525B]">
                Acceso directo a la cuenta de Mesa 4 para dividir y liquidar
              </p>
            </div>
          </div>
          <ArrowRight
            className="h-5 w-5 shrink-0 text-[#71717A] transition-transform duration-120 ease-out [@media(hover:hover)]:group-hover:translate-x-0.5 [@media(hover:hover)]:group-hover:text-[#09090B]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </Link>
      </nav>
    </main>
  );
}
