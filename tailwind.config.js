/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Sora', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        brand: {
          50:  '#f0f7ff',
          100: '#e0f0fe',
          200: '#bae2fd',
          300: '#7cccfb',
          400: '#38b1f6',
          500: '#0e95e2',
          600: '#0276c1',
          700: '#025e9c',
          800: '#064f81',
          900: '#0a426b',
          950: '#072a47',
        },
        surface: {
          0:   '#ffffff',
          50:  '#f8fafc',
          100: '#f0f4f8',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#080d17',
        },
      },
      boxShadow: {
        'card': '0 1px 3px 0 rgba(0,0,0,.06), 0 1px 2px -1px rgba(0,0,0,.06)',
        'card-hover': '0 4px 12px 0 rgba(0,0,0,.10)',
        'glow': '0 0 20px rgba(14,149,226,.25)',
      },
      animation: {
        'fade-in':  'fadeIn .25s ease',
        'slide-up': 'slideUp .3s cubic-bezier(.16,1,.3,1)',
        'pulse-dot': 'pulseDot 1.4s ease infinite',
      },
      keyframes: {
        fadeIn:   { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp:  { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseDot: { '0%,100%': { transform: 'scale(1)', opacity: '1' }, '50%': { transform: 'scale(1.4)', opacity: '.6' } },
      },
    },
  },
  plugins: [],
}
