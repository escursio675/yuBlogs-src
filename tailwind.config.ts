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
      accent: '#2D5016', 'accent-tint': '#EEF4E9', 'accent-text': '#2D5016',
      'light-background': '#FAF7F2', 'light-surface': '#FFFFFF', 'light-surface-subtle': '#F4EFE6',
      'light-on-surface': '#2C2C2C', 'light-on-surface-muted': '#6B6864', 'light-outline': 'rgba(44,44,44,0.1)',
    },
    borderRadius: { sm: '6px', DEFAULT: '8px', md: '12px', lg: '16px' },
    spacing: { 'gutter-xs': '4px', 'gutter-sm': '8px', 'gutter-md': '16px', 'gutter-lg': '24px', 'gutter-xl': '32px' },
    fontFamily: {
      ...Object.fromEntries(['sans', 'display', 'title'].map((k) => [k, ['Satoshi', 'sans-serif']])),
      logo: ['ApercuMono', 'monospace'],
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
