import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';
import forms from '@tailwindcss/forms';
import cq from '@tailwindcss/container-queries';

type Size = [string, { lineHeight: string; letterSpacing: string; fontWeight: string }];
const type = (size: string, line: string, spacing: string, weight: string): Size => [size, { lineHeight: line, letterSpacing: spacing, fontWeight: weight }];

export default {
  content: ['./src/**/*.{astro,md,js}'],
  theme: { extend: {
    colors: {
      accent: 'var(--accent)',
      'accent-tint': 'var(--accent-tint)',
      'accent-text': 'var(--accent-text)',
      'light-background': 'var(--background)',
      'light-surface': 'var(--surface)',
      'light-surface-subtle': 'var(--surface-subtle)',
      'light-on-surface': 'var(--text)',
      'light-on-surface-muted': 'var(--text-muted)',
      'light-outline': 'var(--border)',
    },
    borderRadius: { sm: '6px', DEFAULT: '8px', md: '12px', lg: '16px' },
    spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px', 'gutter-xl': '32px' },
    fontFamily: {
      ...Object.fromEntries(['sans', 'display', 'title'].map((k) => [k, ['var(--font-body)', 'sans-serif']])),
      satoshi: ['Satoshi', 'sans-serif'],
      logo: ['ApercuMono', 'monospace'],
      jetbrains: ['JetBrainsMono', 'monospace'],
      times: ['TimesNewRoman', 'serif'],
      pixeloperator: ['PixelOperator', 'sans-serif'],
    },
    fontSize: {
      'display-lg': type('44px', '52px', '-0.5px', '700'),
      'display-lg-mobile': type('32px', '38px', '-0.25px', '600'),
      'headline-md': type('28px', '36px', '-0.25px', '600'),
      'title-lg': type('18px', '26px', '-0.1px', '600'),
      'title-sm': type('15px', '22px', '0', '600'),
      'body-lg': type('17px', '28px', '0', '400'),
      'body-md': type('15px', '24px', '0', '400'),
      'label-md': type('13px', '18px', '0.1px', '500'),
      'label-sm': type('12px', '16px', '0.2px', '400'),
    },
    transitionDuration: { 'state-change': '120ms' },
  } },
  plugins: [forms, cq, typography],
} satisfies Config;
