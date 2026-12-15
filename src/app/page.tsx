import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Github,
  LayoutGrid,
  QrCode,
  ReceiptText,
} from 'lucide-react';

import { Badge } from '@/components/ui';

const GITHUB_REPO_URL = 'https://github.com/DiegoBCA/bestopay';

const DESKTOP_PREVIEW_ROWS = [
  {
    table: 'Mesa 4',
    status: 'open' as const,
    label: 'Abierta',
    amount: '$8.00',
    accentClass: 'border-l-4 border-l-[#DC2626]',
  },
  {
    table: 'Mesa 7',
    status: 'partial' as const,
    label: 'En proceso',
    amount: '$145.00',
    accentClass: 'border-l-4 border-l-[#EAB308]',
  },
  {
    table: 'Mesa 2',
    status: 'paid' as const,
    label: 'Pagada',
    amount: '$0.00',
    accentClass: 'border-l-4 border-l-[#16A34A]',
  },
];

const PHONE_PREVIEW_ITEMS = [
  { name: 'Tacos al Pastor', price: '$2.00', checked: true },
  { name: 'Horchata', price: '$1.00', checked: true },
  { name: 'Guacamole', price: '$3.00', checked: false },
];

const KEY_FIGURES = [
  { value: '0%', label: 'Comisión por cobro' },
  { value: '< 3 s', label: 'Confirmación en vivo' },
  { value: '1 foto', label: 'Para cargar la comanda' },
];

const EXTRACTED_PREVIEW_ITEMS = [
  { name: 'Tacos al Pastor', price: '$2.00' },
  { name: 'Guacamole', price: '$3.00' },
  { name: 'Horchata', price: '$1.00' },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[#FAFAFA] text-[#09090B]">
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 min-h-[64px]">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-lg px-1 font-heading text-lg font-bold tracking-tight text-[#09090B] transition-transform duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
          >
            BestoPay
          </Link>

          <nav
            aria-label="Navegación principal"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            <Link
              href="/admin"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#52525B] transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
            >
              Panel de mesas
            </Link>
            <Link
              href="/mesa/mesa-4"
              className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-[#52525B] transition-[background-color,color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
            >
              Vista de mesa
            </Link>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Repositorio de BestoPay en GitHub"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E4E4E7] bg-white px-3 text-sm font-medium text-[#09090B] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
            >
              <Github className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="ml-2 hidden sm:inline">GitHub</span>
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section
          aria-labelledby="hero-heading"
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20"
        >
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-6">
              <h1
                id="hero-heading"
                className="font-heading text-4xl font-bold tracking-tight text-[#09090B] sm:text-5xl leading-[1.08]"
              >
                Divide y cobra cada mesa en segundos
              </h1>

              <p className="mt-4 max-w-lg text-base text-[#52525B] sm:text-lg leading-relaxed">
                De una foto de la comanda al pago confirmado directo en tu banco, sin
                esperar la terminal.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/mesa/mesa-4"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#09090B] bg-[#09090B] px-5 py-3 text-sm font-medium text-white transition-[background-color,border-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#27272A] [@media(hover:hover)]:hover:border-[#27272A]"
                >
                  <span>Probar vista de mesa</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </Link>

                <Link
                  href="/admin"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-5 py-3 text-sm font-medium text-[#09090B] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Abrir panel de mesas</span>
                </Link>

                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-3.5 py-3 text-sm font-medium text-[#52525B] transition-[color,background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
                >
                  <Github className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6" aria-hidden="true">
              <div className="relative sm:pb-16">
                <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white sm:mr-14">
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#F4F4F5] px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                    </div>
                    <span className="text-xs font-medium text-[#52525B]">
                      Panel de mesas
                    </span>
                    <span className="w-9" />
                  </div>

                  <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3">
                    <span className="text-xs font-medium text-[#52525B]">
                      Ahorro en comisiones hoy
                    </span>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#09090B]">
                      $4,620.00
                    </span>
                  </div>

                  <ul className="divide-y divide-[#E4E4E7]">
                    {DESKTOP_PREVIEW_ROWS.map((row) => (
                      <li
                        key={row.table}
                        className={`flex items-center justify-between gap-2 px-4 py-3.5 ${row.accentClass}`}
                      >
                        <span className="font-heading text-sm font-semibold text-[#09090B]">
                          {row.table}
                        </span>
                        <div className="flex items-center gap-2.5">
                          <Badge variant={row.status} showDot>
                            {row.label}
                          </Badge>
                          <span className="w-16 text-right font-mono tabular-nums text-sm font-semibold text-[#09090B]">
                            {row.amount}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 mx-auto w-full max-w-[264px] rounded-[28px] border-2 border-[#09090B] bg-white p-3.5 shadow-xl sm:mt-0 sm:mx-0 sm:w-[248px] sm:absolute sm:bottom-0 sm:right-0">
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7]" />

                  <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-2.5">
                    <span className="font-heading text-sm font-bold text-[#09090B]">
                      Mesa 4
                    </span>
                    <span className="font-mono tabular-nums text-xs font-medium text-[#52525B]">
                      2 elegidos
                    </span>
                  </div>

                  <ul className="divide-y divide-[#E4E4E7]">
                    {PHONE_PREVIEW_ITEMS.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              item.checked
                                ? 'border-[#09090B] bg-[#09090B] text-white'
                                : 'border-[#D4D4D8] bg-white text-transparent'
                            }`}
                          >
                            <Check className="h-3 w-3" strokeWidth={2} />
                          </span>
                          <span className="truncate font-medium text-[#09090B]">
                            {item.name}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono tabular-nums font-semibold text-[#09090B]">
                          {item.price}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-2 flex items-center justify-between rounded-lg bg-[#F4F4F5] px-3 py-2">
                    <span className="text-xs font-medium text-[#52525B]">
                      QR bancario listo
                    </span>
                    <QrCode className="h-5 w-5 text-[#09090B]" strokeWidth={1.75} />
                  </div>

                  <div className="mt-2.5 flex min-h-[40px] items-center justify-center rounded-lg bg-[#09090B] px-3 text-xs font-semibold text-white">
                    <span className="font-mono tabular-nums">Pagar $3.00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Cifras clave"
          className="border-y border-[#E4E4E7] bg-white"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[#E4E4E7] px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0">
            {KEY_FIGURES.map((figure) => (
              <div
                key={figure.value}
                className="flex items-baseline justify-between gap-4 py-6 md:block md:px-6 md:first:pl-0 md:last:pr-0"
              >
                <p className="font-mono tabular-nums text-3xl font-bold tracking-tight text-[#09090B] sm:text-4xl">
                  {figure.value}
                </p>
                <p className="mt-1.5 text-sm font-medium text-[#52525B]">
                  {figure.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="bento-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
        >
          <h2
            id="bento-heading"
            className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
          >
            Ventajas de un vistazo
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            <article className="flex flex-col overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
              <div
                className="flex min-h-[210px] items-center justify-center gap-3 border-b border-[#E4E4E7] bg-[#FAFAFA] p-5"
                aria-hidden="true"
              >
                <div className="w-24 shrink-0 rounded-lg bg-white p-3">
                  <ReceiptText className="h-5 w-5 text-[#52525B]" strokeWidth={1.75} />
                  <div className="mt-2.5 space-y-1.5">
                    <div className="h-1.5 w-full rounded bg-[#E4E4E7]" />
                    <div className="h-1.5 w-4/5 rounded bg-[#E4E4E7]" />
                    <div className="h-1.5 w-3/5 rounded bg-[#E4E4E7]" />
                  </div>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-[#71717A]" strokeWidth={1.75} />

                <div className="min-w-0 flex-1 rounded-lg bg-white px-3 py-1 divide-y divide-[#E4E4E7]">
                  {EXTRACTED_PREVIEW_ITEMS.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[#09090B]">
                        {item.name}
                      </span>
                      <span className="shrink-0 font-mono tabular-nums font-semibold text-[#09090B]">
                        {item.price}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-heading text-base font-semibold tracking-tight text-[#09090B]">
                  Comanda digital al instante
                </h3>
                <p className="mt-1 text-sm text-[#52525B]">
                  Toma foto al ticket y carga cada platillo sin cambiar tu POS.
                </p>
              </div>
            </article>

            <article className="flex flex-col overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
              <div
                className="flex min-h-[210px] flex-col justify-center gap-3 border-b border-[#E4E4E7] bg-[#FAFAFA] p-5"
                aria-hidden="true"
              >
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#F4F4F5] p-1 text-xs font-medium">
                  <span className="rounded-md bg-white py-2 text-center text-[#09090B]">
                    Por platillo
                  </span>
                  <span className="py-2 text-center text-[#52525B]">
                    Partes iguales
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs font-semibold">
                  <span className="rounded-lg bg-white py-2 text-center text-[#09090B]">
                    ÷ 2
                  </span>
                  <span className="rounded-lg bg-[#09090B] py-2 text-center text-white">
                    ÷ 3
                  </span>
                  <span className="rounded-lg bg-white py-2 text-center text-[#09090B]">
                    ÷ 4
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5 text-xs">
                  <span className="font-medium text-[#09090B]">
                    Guacamole al centro
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#52525B]">
                    $1.00 por persona
                  </span>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-heading text-base font-semibold tracking-tight text-[#09090B]">
                  Cada quien paga lo suyo
                </h3>
                <p className="mt-1 text-sm text-[#52525B]">
                  Divide platillos compartidos o parte la cuenta en segundos.
                </p>
              </div>
            </article>

            <article className="flex flex-col overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
              <div
                className="flex min-h-[210px] flex-col justify-center gap-3 border-b border-[#E4E4E7] bg-[#FAFAFA] p-5"
                aria-hidden="true"
              >
                <div className="rounded-lg bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                      <CheckCircle2
                        className="h-4 w-4 text-[#16A34A] shrink-0"
                        strokeWidth={1.75}
                      />
                      <span>Cuenta pagada</span>
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#09090B]">
                      BP482910
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-white px-3 py-2.5">
                  <Badge variant="open" showDot>
                    Abierta
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-[#71717A] shrink-0" strokeWidth={1.75} />
                  <Badge variant="partial" showDot>
                    En proceso
                  </Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-[#71717A] shrink-0" strokeWidth={1.75} />
                  <Badge variant="paid" showDot>
                    Pagada
                  </Badge>
                </div>
              </div>

              <div className="p-5">
                <h3 className="font-heading text-base font-semibold tracking-tight text-[#09090B]">
                  Control en tiempo real
                </h3>
                <p className="mt-1 text-sm text-[#52525B]">
                  Cada pago confirmado vía CoDi y pey cierra la mesa automáticamente.
                </p>
              </div>
            </article>
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6"
        >
          <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#E4E4E7] bg-white p-6 sm:p-10 lg:flex-row lg:items-center">
            <h2
              id="cta-heading"
              className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
            >
              Pruébalo ahora en vivo
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center shrink-0">
              <Link
                href="/mesa/mesa-4"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#09090B] bg-[#09090B] px-5 py-3 text-sm font-medium text-white transition-[background-color,border-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#27272A] [@media(hover:hover)]:hover:border-[#27272A]"
              >
                <span>Probar vista de mesa</span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </Link>

              <Link
                href="/admin"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#E4E4E7] bg-white px-5 py-3 text-sm font-medium text-[#09090B] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
              >
                <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Abrir panel de mesas</span>
              </Link>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3 text-sm font-medium text-[#09090B] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#E4E4E7]"
              >
                <Github className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>GitHub</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-[#71717A] sm:flex-row sm:items-center sm:px-6">
          <p>BestoPay · Pagos en mesa integrados con CoDi mediante el API de pey</p>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-[#52525B] transition-colors duration-120 [@media(hover:hover)]:hover:text-[#09090B]"
          >
            <Github className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>DiegoBCA/bestopay</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
