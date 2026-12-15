import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-dm-sans)', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['var(--font-jakarta)', 'var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        card: 'var(--bg-card)',
        subtle: 'var(--bg-subtle)',
        'border-subtle': 'var(--border-subtle)',
        brand: {
          primary: 'var(--brand-primary)',
          hover: 'var(--brand-hover)',
        },
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        status: {
          open: 'var(--status-open)',
          'open-bg': 'var(--status-open-bg)',
          partial: 'var(--status-partial)',
          'partial-border': 'var(--status-partial-border)',
          'partial-bg': 'var(--status-partial-bg)',
          paid: 'var(--status-paid)',
          'paid-border': 'var(--status-paid-border)',
          'paid-bg': 'var(--status-paid-bg)',
        },
      },
      transitionDuration: {
        '120': '120ms',
        '180': '180ms',
        '200': '200ms',
      },
      transitionTimingFunction: {
        'out-strong': 'cubic-bezier(0.165, 0.84, 0.44, 1)',
      },
    },
  },
  plugins: [],
};

export default config;
