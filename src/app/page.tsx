import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Github,
  LayoutGrid,
  QrCode,
  ReceiptText,
  Sparkles,
} from 'lucide-react';

import { Badge } from '@/components/ui';

const GITHUB_REPO_URL = 'https://github.com/DiegoBCA/bestopay2000';

const DESKTOP_PREVIEW_ROWS = [
  {
    table: 'Mesa 4',
    detail: '4 platillos activos',
    status: 'open' as const,
    label: 'Abierta',
    amount: '$8.00',
    accentClass: 'border-l-4 border-l-[#DC2626]',
  },
  {
    table: 'Mesa 7',
    detail: '2 de 4 pagados',
    status: 'partial' as const,
    label: 'En proceso',
    amount: '$145.00',
    accentClass: 'border-l-4 border-l-[#EAB308]',
  },
  {
    table: 'Mesa 2',
    detail: 'Cuenta liquidada',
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
  {
    value: '0%',
    title: 'Comisión por cobro',
    description:
      'Frente al 3% o más que retiene una terminal bancaria tradicional en cada venta.',
  },
  {
    value: '< 3 s',
    title: 'Confirmación en vivo',
    description:
      'Al autorizar el pago desde el banco, el recibo y el panel del mesero se actualizan solos.',
  },
  {
    value: '1 foto',
    title: 'Sin cambiar tu sistema',
    description:
      'Fotografía la comanda en papel y cada platillo aparece listo en la mesa con su precio.',
  },
];

const EXTRACTED_PREVIEW_ITEMS = [
  { name: 'Tacos al Pastor', price: '$2.00' },
  { name: 'Guacamole al Centro', price: '$3.00' },
  { name: 'Agua de Horchata', price: '$1.00' },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[#FAFAFA] text-[#09090B]">
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAFAFA]/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-[64px] max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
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
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#E4E4E7] bg-white px-3 text-sm font-medium text-[#09090B] shadow-sm transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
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
          className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-24"
        >
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-6">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#52525B] shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#09090B]" strokeWidth={1.75} aria-hidden="true" />
                <span>Cobro inteligente en mesa para restaurantes</span>
              </p>

              <h1
                id="hero-heading"
                className="mt-5 font-heading text-4xl font-bold leading-[1.06] tracking-tight text-[#09090B] sm:text-5xl"
              >
                Divide y cobra cada mesa en segundos
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#52525B] sm:text-lg">
                Toma una foto a la comanda de papel y BestoPay crea la cuenta interactiva de la
                mesa. Cada comensal elige lo que consumió y paga directo desde su banco, mientras
                tu equipo ve el semáforo actualizarse en tiempo real.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/mesa/mesa-4"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#09090B] bg-[#09090B] px-5 py-3 text-sm font-medium text-white shadow-[0_4px_14px_rgba(9,9,11,0.18)] transition-[background-color,border-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:border-[#27272A] [@media(hover:hover)]:hover:bg-[#27272A]"
                >
                  <span>Probar vista de mesa</span>
                  <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </Link>

                <Link
                  href="/admin"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-5 py-3 text-sm font-medium text-[#09090B] shadow-sm transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Abrir panel de mesas</span>
                </Link>

                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-3.5 py-3 text-sm font-medium text-[#52525B] transition-[color,background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
                >
                  <Github className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Ver en GitHub</span>
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6" aria-hidden="true">
              <div className="relative sm:pb-20">
                <div className="overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-[0_2px_6px_rgba(9,9,11,0.04),0_18px_40px_rgba(9,9,11,0.08)] sm:mr-16">
                  <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D8]" />
                    </div>
                    <span className="text-xs font-medium text-[#52525B]">
                      Panel de mesas en vivo
                    </span>
                    <span className="w-9" />
                  </div>

                  <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3.5">
                    <div>
                      <p className="text-xs font-medium text-[#52525B]">
                        Ahorro en comisiones hoy
                      </p>
                      <p className="text-[11px] text-[#71717A]">
                        Comparado con cobro en terminal
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-base font-bold text-[#09090B]">
                      $4,620.00
                    </span>
                  </div>

                  <ul className="divide-y divide-[#E4E4E7]">
                    {DESKTOP_PREVIEW_ROWS.map((row) => (
                      <li
                        key={row.table}
                        className={`flex items-center justify-between gap-2 px-4 py-4 ${row.accentClass}`}
                      >
                        <div className="min-w-0">
                          <p className="font-heading text-sm font-semibold text-[#09090B]">
                            {row.table}
                          </p>
                          <p className="text-xs text-[#71717A]">{row.detail}</p>
                        </div>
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

                <div className="mx-auto mt-6 w-full max-w-[268px] rounded-[30px] border-2 border-[#09090B] bg-white p-4 shadow-[0_24px_60px_rgba(9,9,11,0.22)] sm:absolute sm:bottom-0 sm:right-0 sm:mx-0 sm:mt-0 sm:w-[252px]">
                  <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E4E4E7]" />

                  <div className="flex items-center justify-between border-b border-[#E4E4E7] pb-2.5">
                    <div>
                      <span className="font-heading text-sm font-bold text-[#09090B]">
                        Mesa 4
                      </span>
                      <p className="text-[11px] text-[#71717A]">Tu cuenta en el celular</p>
                    </div>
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

                  <div className="mt-2 flex items-center justify-between rounded-xl bg-[#F4F4F5] px-3 py-2.5">
                    <span className="text-xs font-medium text-[#52525B]">
                      QR bancario listo
                    </span>
                    <QrCode className="h-5 w-5 text-[#09090B]" strokeWidth={1.75} />
                  </div>

                  <div className="mt-2.5 flex min-h-[42px] items-center justify-center rounded-xl bg-[#09090B] px-3 text-xs font-semibold text-white">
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
                className="py-7 md:px-8 md:first:pl-0 md:last:pr-0"
              >
                <p className="font-mono tabular-nums text-3xl font-bold tracking-tight text-[#09090B] sm:text-4xl">
                  {figure.value}
                </p>
                <p className="mt-2 font-heading text-sm font-semibold text-[#09090B]">
                  {figure.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[#52525B]">
                  {figure.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="bento-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"
        >
          <div className="max-w-2xl">
            <h2
              id="bento-heading"
              className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
            >
              Cómo transforma la operación en tu restaurante
            </h2>
            <p className="mt-2 text-base text-[#52525B]">
              Tres pasos simples para digitalizar tus comandas, agilizar las cuentas compartidas y
              recibir cada pago sin fricción.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-[0_2px_6px_rgba(9,9,11,0.03),0_12px_30px_rgba(9,9,11,0.06)] transition-transform duration-180 ease-out lg:col-span-7 [@media(hover:hover)]:hover:-translate-y-0.5">
              <div
                className="flex min-h-[240px] flex-col items-center justify-center gap-4 border-b border-[#E4E4E7] bg-[#F4F4F5]/70 p-6 sm:flex-row sm:gap-5"
                aria-hidden="true"
              >
                <div className="w-full max-w-[160px] shrink-0 rounded-xl border border-[#E4E4E7] bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <ReceiptText className="h-5 w-5 text-[#09090B]" strokeWidth={1.75} />
                    <span className="text-[11px] font-medium text-[#71717A]">Comanda</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    <div className="h-2 w-full rounded bg-[#E4E4E7]" />
                    <div className="h-2 w-4/5 rounded bg-[#E4E4E7]" />
                    <div className="h-2 w-3/4 rounded bg-[#E4E4E7]" />
                    <div className="h-2 w-1/2 rounded bg-[#D4D4D8]" />
                  </div>
                </div>

                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#09090B] text-white shadow-sm">
                  <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" strokeWidth={1.75} />
                </span>

                <div className="w-full min-w-0 flex-1 rounded-xl border border-[#E4E4E7] bg-white px-4 py-1.5 shadow-md divide-y divide-[#E4E4E7]">
                  {EXTRACTED_PREVIEW_ITEMS.map((item) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs sm:text-sm"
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

              <div className="p-6 sm:p-7">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#71717A]">
                  01 · Escaneo automático
                </span>
                <h3 className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-[#09090B]">
                  Comanda en papel a cuenta digital al instante
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
                  El mesero sube una fotografía del ticket o comanda escrita a mano y BestoPay
                  extrae cada platillo con su precio individual, desglosando cantidades múltiples
                  para que no tengas que cambiar tu sistema actual.
                </p>
              </div>
            </article>

            <article className="flex flex-col overflow-hidden rounded-2xl border border-[#27272A] bg-[#09090B] text-white shadow-[0_12px_36px_rgba(9,9,11,0.22)] transition-transform duration-180 ease-out lg:col-span-5 [@media(hover:hover)]:hover:-translate-y-0.5">
              <div
                className="flex min-h-[240px] flex-col justify-center gap-3.5 border-b border-[#27272A] bg-[#18181B] p-6"
                aria-hidden="true"
              >
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#09090B] p-1 text-xs font-medium">
                  <span className="rounded-lg bg-white py-2 text-center text-[#09090B] shadow-sm">
                    Por platillo
                  </span>
                  <span className="py-2 text-center text-[#A1A1AA]">
                    Partes iguales
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs font-semibold">
                  <span className="rounded-xl border border-[#27272A] bg-[#09090B] py-2.5 text-center text-[#E4E4E7]">
                    ÷ 2
                  </span>
                  <span className="rounded-xl bg-white py-2.5 text-center text-[#09090B] shadow-sm">
                    ÷ 3
                  </span>
                  <span className="rounded-xl border border-[#27272A] bg-[#09090B] py-2.5 text-center text-[#E4E4E7]">
                    ÷ 4
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#27272A] bg-[#09090B] px-3.5 py-3 text-xs">
                  <span className="font-medium text-white">
                    Guacamole al centro
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#D4D4D8]">
                    $1.00 por persona
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-7">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#A1A1AA]">
                  02 · Experiencia del comensal
                </span>
                <h3 className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-white">
                  Cada persona divide y paga lo suyo
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#D4D4D8]">
                  Sin descargar ninguna aplicación: el comensal elige sus propios platillos, divide
                  un platillo compartido entre amigos o parte la cuenta en partes iguales con
                  propina incluida.
                </p>
              </div>
            </article>

            <article className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-[0_2px_6px_rgba(9,9,11,0.03),0_14px_34px_rgba(9,9,11,0.06)] transition-transform duration-180 ease-out lg:col-span-12 lg:grid-cols-12 [@media(hover:hover)]:hover:-translate-y-0.5">
              <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6">
                <span className="font-mono tabular-nums text-xs font-semibold text-[#71717A]">
                  03 · Conciliación automática en vivo
                </span>
                <h3 className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-[#09090B] sm:text-2xl">
                  Control total para tu equipo sin recargar pantallas
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#52525B] sm:text-base">
                  Al autorizar el pago por QR o notificación bancaria mediante CoDi y el API de
                  pey, BestoPay recibe la confirmación firmada en segundos, emite el comprobante al
                  comensal, bloquea platillos en proceso para evitar cobros duplicados y cambia el
                  semáforo de la mesa automáticamente.
                </p>
              </div>

              <div
                className="flex flex-col justify-center gap-4 border-t border-[#E4E4E7] bg-[#F4F4F5]/70 p-6 sm:p-8 lg:col-span-6 lg:border-l lg:border-t-0"
                aria-hidden="true"
              >
                <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 shadow-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#15803D]">
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#16A34A]"
                        strokeWidth={1.75}
                      />
                      <span>Cuenta pagada</span>
                    </span>
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#09090B]">
                      Folio BP482910
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#52525B]">
                    Confirmación recibida directo en la cuenta bancaria del restaurante
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E4E7] bg-white px-4 py-3.5 shadow-sm">
                  <Badge variant="open" showDot>
                    Abierta
                  </Badge>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#71717A]" strokeWidth={1.75} />
                  <Badge variant="partial" showDot>
                    En proceso
                  </Badge>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#71717A]" strokeWidth={1.75} />
                  <Badge variant="paid" showDot>
                    Pagada
                  </Badge>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20"
        >
          <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-[0_2px_8px_rgba(9,9,11,0.04),0_16px_40px_rgba(9,9,11,0.06)] sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2
                id="cta-heading"
                className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
              >
                Pruébalo ahora en vivo
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#52525B] sm:text-base">
                Abre el panel de mesas en una pestaña y la vista de Mesa 4 en otra para comprobar
                cómo se dividen los platillos y cambia el semáforo al instante.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/mesa/mesa-4"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#09090B] bg-[#09090B] px-5 py-3 text-sm font-medium text-white shadow-[0_4px_14px_rgba(9,9,11,0.18)] transition-[background-color,border-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:border-[#27272A] [@media(hover:hover)]:hover:bg-[#27272A]"
              >
                <span>Probar vista de mesa</span>
                <ArrowRight className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              </Link>

              <Link
                href="/admin"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-white px-5 py-3 text-sm font-medium text-[#09090B] shadow-sm transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5]"
              >
                <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Abrir panel de mesas</span>
              </Link>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-4 py-3 text-sm font-medium text-[#09090B] transition-[background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#E4E4E7]"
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
            <span>DiegoBCA/bestopay2000</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
