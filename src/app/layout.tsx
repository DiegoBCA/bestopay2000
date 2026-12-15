import type { Metadata, Viewport } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import { Toaster } from 'sonner';

import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'BestoPay | Pago en mesa al instante',
  description:
    'Divide y liquida tu cuenta de restaurante desde tu celular sin esperas ni comisiones.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FAFAFA',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${plusJakartaSans.variable} ${dmSans.variable} ${jetBrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[#FAFAFA] font-sans text-[#09090B]">
        {children}
        <Toaster
          position="top-center"
          duration={2500}
          toastOptions={{
            style: {
              background: '#FFFFFF',
              color: '#09090B',
              border: '1px solid #E4E4E7',
              borderRadius: '12px',
              boxShadow: 'none',
              fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
            },
          }}
        />
      </body>
    </html>
  );
}
