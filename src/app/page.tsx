import Link from 'next/link';
import {
  ArrowRight,
  Camera,
  Github,
  Layers,
  LayoutGrid,
  Lock,
  QrCode,
  ShieldCheck,
  Zap,
} from 'lucide-react';

import { Badge } from '@/components/ui';

const GITHUB_REPO_URL = 'https://github.com/DiegoBCA/bestopay';

const PREVIEW_TABLES = [
  {
    name: 'Mesa 4',
    detail: '4 platillos',
    status: 'open' as const,
    label: 'Abierta',
    amount: '$8.00',
    accentClass: 'border-l-4 border-l-[#DC2626]',
  },
  {
    name: 'Mesa 7',
    detail: '2 de 4 pagados',
    status: 'partial' as const,
    label: 'En proceso',
    amount: '$145.00',
    accentClass: 'border-l-4 border-l-[#EAB308]',
  },
  {
    name: 'Mesa 2',
    detail: 'Cuenta liquidada',
    status: 'paid' as const,
    label: 'Pagada',
    amount: '$0.00',
    accentClass: 'border-l-4 border-l-[#16A34A]',
  },
];

const METRICS = [
  {
    value: '0%',
    description:
      'Comisión por transacción frente a 3% o más en terminales bancarias',
  },
  {
    value: 'En segundos',
    description:
      'Confirmación automática en pantalla mediante webhooks firmados',
  },
  {
    value: 'Sin cambiar POS',
    description:
      'Escaneo de comandas en papel listo para operar el mismo día',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: 'Paso 01',
    title: 'Fotografía la comanda',
    description:
      'El mesero sube una foto del ticket y cada platillo se registra automáticamente con su precio individual.',
    icon: Camera,
  },
  {
    step: 'Paso 02',
    title: 'Cada comensal elige lo suyo',
    description:
      'Escanea el QR de la mesa, selecciona sus platillos o divide en partes iguales, agrega propina y paga por QR CoDi o notificación al celular.',
    icon: QrCode,
  },
  {
    step: 'Paso 03',
    title: 'Semáforo actualizado al instante',
    description:
      'Al autorizar en su app bancaria, pey envía el webhook firmado, se emite el comprobante y el panel del mesero cambia de estado sin recargar.',
    icon: LayoutGrid,
  },
];

const PRODUCTION_CAPABILITIES = [
  {
    title: 'API productiva de pey',
    description:
      'Cobros reales con QR CoDi descargable y notificación push al número celular.',
    icon: Zap,
  },
  {
    title: 'Seguridad en cada cobro',
    description:
      'Montos calculados en servidor, validación criptográfica con Standard Webhooks e idempotencia ante reintentos.',
    icon: ShieldCheck,
  },
  {
    title: 'Control de concurrencia',
    description:
      'Bloqueo temporal de platillos en proceso para evitar cobros duplicados en la misma mesa.',
    icon: Lock,
  },
  {
    title: 'Operación completa',
    description:
      'Alertas en vivo al mesero, cobro manual en efectivo con doble toque y cálculo real de ahorro en comisiones.',
    icon: Layers,
  },
];

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-[#FAFAFA] text-[#09090B]">
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-[#FAFAFA]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 min-h-[64px]">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg px-1 transition-transform duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
          >
            <span
              className="h-2 w-2 rounded-full bg-[#09090B] shrink-0"
              aria-hidden="true"
            />
            <span className="font-heading text-lg font-bold tracking-tight text-[#09090B]">
              BestoPay
            </span>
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
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <p className="text-xs font-medium uppercase tracking-wider text-[#71717A]">
                Pagos en mesa para restaurantes en México
              </p>

              <h1
                id="hero-heading"
                className="mt-3 font-heading text-4xl font-bold tracking-tight text-[#09090B] sm:text-5xl leading-[1.1]"
              >
                Cobra cada mesa con CoDi al instante y con 0% de comisión
              </h1>

              <p className="mt-5 max-w-xl text-base text-[#52525B] sm:text-lg leading-relaxed">
                Digitaliza comandas con una fotografía, deja que cada comensal divida su
                cuenta desde su celular y recibe la confirmación en vivo directo en tu
                cuenta bancaria mediante el API de pey.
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
                  <span>Abrir panel de mesero</span>
                </Link>

                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm font-medium text-[#52525B] transition-[color,background-color,transform] duration-120 ease-out active:scale-[0.98] motion-reduce:active:scale-100 [@media(hover:hover)]:hover:bg-[#F4F4F5] [@media(hover:hover)]:hover:text-[#09090B]"
                >
                  <Github className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Ver repositorio en GitHub</span>
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
                <div className="border-b border-[#E4E4E7] px-5 py-4">
                  <h2 className="font-heading text-base font-semibold tracking-tight text-[#09090B]">
                    Control de mesas en vivo
                  </h2>
                  <p className="mt-1 text-xs text-[#52525B]">
                    Actualización automática al confirmar el pago
                  </p>
                </div>

                <ul className="divide-y divide-[#E4E4E7]">
                  {PREVIEW_TABLES.map((row) => (
                    <li
                      key={row.name}
                      className={`flex items-center justify-between gap-3 px-5 py-4 ${row.accentClass}`}
                    >
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-semibold text-[#09090B]">
                          {row.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#52525B]">{row.detail}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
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

                <div className="border-t border-[#E4E4E7] bg-[#FAFAFA] px-5 py-3.5">
                  <p className="text-xs text-[#52525B]">
                    Liquidación directa vía CoDi y pey sin terminales adicionales
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Métricas operativas"
          className="border-y border-[#E4E4E7] bg-white"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[#E4E4E7] px-4 sm:px-6 md:grid-cols-3 md:divide-x md:divide-y-0">
            {METRICS.map((metric) => (
              <div key={metric.value} className="py-6 md:px-6 md:first:pl-0 md:last:pr-0">
                <p className="font-mono tabular-nums text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
                  {metric.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="how-it-works-heading"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6"
        >
          <div className="max-w-2xl">
            <h2
              id="how-it-works-heading"
              className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
            >
              Cómo funciona
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {HOW_IT_WORKS_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="rounded-xl border border-[#E4E4E7] bg-white p-6"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono tabular-nums text-xs font-semibold uppercase tracking-wider text-[#71717A]">
                      {item.step}
                    </span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#09090B]">
                      <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-4 font-heading text-lg font-semibold tracking-tight text-[#09090B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="production-heading"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6"
        >
          <div className="max-w-2xl">
            <h2
              id="production-heading"
              className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
            >
              Construido para producción
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {PRODUCTION_CAPABILITIES.map((capability) => {
              const Icon = capability.icon;
              return (
                <article
                  key={capability.title}
                  className="rounded-xl border border-[#E4E4E7] bg-white p-6"
                >
                  <div className="flex items-start gap-4">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F4F4F5] text-[#09090B]">
                      <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-heading text-base font-semibold tracking-tight text-[#09090B]">
                        {capability.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#52525B] leading-relaxed">
                        {capability.description}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className="mx-auto max-w-6xl px-4 pb-16 sm:px-6"
        >
          <div className="flex flex-col justify-between gap-6 rounded-xl border border-[#E4E4E7] bg-white p-6 sm:p-10 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <h2
                id="cta-heading"
                className="font-heading text-2xl font-bold tracking-tight text-[#09090B] sm:text-3xl"
              >
                Pruébalo ahora mismo en vivo
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[#52525B] sm:text-base">
                Explora la vista del comensal en Mesa 4 o abre el tablero operativo de
                mesas en tiempo real.
              </p>
            </div>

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
                <span>Abrir panel de mesero</span>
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
          <p>BestoPay · Proyecto independiente integrado con CoDi mediante el API de pey</p>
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
