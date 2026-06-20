/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Fond quasi-noir profond
        void: {
          900: '#0A0B0F',
          800: '#0D0E14',
          700: '#12141C',
          600: '#171922',
        },
        // Accent électrique (donnée clé)
        lime: {
          DEFAULT: '#9EFF00',
          soft: '#C4FF66',
        },
        cyan: {
          DEFAULT: '#00E5FF',
          soft: '#66F0FF',
        },
        // Secondaire magenta -> orange (glow d'accent)
        magenta: '#FF2EA6',
        orange: '#FF7A1A',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        sans: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(158,255,0,0.18), 0 0 40px -8px rgba(158,255,0,0.35)',
        'glow-cyan': '0 0 0 1px rgba(0,229,255,0.18), 0 0 40px -8px rgba(0,229,255,0.35)',
        card: '0 8px 40px -12px rgba(0,0,0,0.7)',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'mesh-drift': {
          '0%,100%': { transform: 'translate(0,0) scale(1)' },
          '33%': { transform: 'translate(6%,-4%) scale(1.1)' },
          '66%': { transform: 'translate(-5%,5%) scale(0.95)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.7' },
          '100%': { transform: 'scale(1.6)', opacity: '0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'mesh-drift': 'mesh-drift 24s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 1.4s ease-out infinite',
      },
    },
  },
  plugins: [],
};
