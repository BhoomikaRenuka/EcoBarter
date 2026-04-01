/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0fdf4', // Soft Mint Tint for backgrounds
          500: '#064e3b', // Forest Green for main buttons, headers, QR pulses
          600: '#059669', // Emerald Accent for active states and eco score highlights
          700: '#047857', // Emerald-700 for gradients
          900: '#022c22', // Charcoal Green for maximum readability
        },
        secondary: {
          50: '#f8fafc', // Slate-50 for main background (keeping for compatibility)
        },
        accent: '#d97706', // Gold/Amber for credits and impact highlights
        dark: {
          bg: '#064e3b', // Forest Green for dark mode
        },
      },
      boxShadow: {
        glow: '0 0 0 4px rgba(16,185,129,0.15)',
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
      },
      backdropBlur: {
        md: '12px',
      },
    },
  },
  plugins: [],
}

