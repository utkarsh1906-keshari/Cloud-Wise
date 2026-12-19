/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#FAFAFA',
        surface: '#FFFFFF',
        subtle: '#F4F4F5',
        line: '#E4E4E7',
        'line-strong': '#D4D4D8',
        ink: '#09090B',
        'ink-secondary': '#52525B',
        'ink-muted': '#71717A',
        accent: {
          DEFAULT: '#0F766E',
          hover: '#115E59',
          subtle: '#F0FDFA',
          border: '#99F6E4',
        },
        breach: {
          DEFAULT: '#DC2626',
          subtle: '#FEF2F2',
          border: '#FECACA',
        },
        warn: {
          DEFAULT: '#B45309',
          subtle: '#FFFBEB',
          border: '#FDE68A',
        },
        ok: {
          DEFAULT: '#15803D',
          subtle: '#F0FDF4',
          border: '#BBF7D0',
        },
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(9, 9, 11, 0.04)',
        panel: '0 1px 2px 0 rgba(9, 9, 11, 0.03)',
      },
    },
  },
  plugins: [],
};
