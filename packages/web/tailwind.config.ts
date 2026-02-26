import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "media",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        soil: {
          50: '#FAF7F3', 100: '#F4EFE8', 200: '#E8DDD0', 300: '#D4C4B0',
          400: '#B5A08E', 500: '#98796A', 600: '#7A5B4A', 700: '#5C3D2E',
          800: '#3E2A18', 900: '#2D1B0E',
        },
        field: {
          50: '#F4FAF4', 100: '#E8F5E8', 200: '#D4ECD4', 300: '#B0D9B0',
          400: '#8DC68D', 500: '#6AB06A', 600: '#4E9A4E', 700: '#3D7A3D',
          800: '#2D5A2D', 900: '#1A3A1A',
        },
        harvest: {
          100: '#FBF5E0', 200: '#F0E4BB', 300: '#E4CC82', 400: '#D4B04A',
          500: '#C49A24', 600: '#A67E1A', 700: '#8B6914',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(45, 27, 14, 0.08), 0 1px 2px rgba(45, 27, 14, 0.04)',
        'card-hover': '0 4px 12px rgba(45, 27, 14, 0.12)',
        widget: '0 2px 8px rgba(45, 27, 14, 0.06)',
      },
      borderRadius: {
        card: '12px',
        button: '10px',
        input: '8px',
      },
      animation: {
        'fade-in-up': 'fadeInUp 0.4s ease-out forwards',
        'slide-in': 'slideInRight 0.3s ease-out forwards',
        'count-up': 'countUp 0.6s ease-out forwards',
        'pulse-gentle': 'pulseGentle 2s ease-in-out infinite',
      },
      keyframes: {
        fadeInUp: { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        slideInRight: { from: { opacity: '0', transform: 'translateX(-16px)' }, to: { opacity: '1', transform: 'translateX(0)' } },
        countUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        pulseGentle: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.7' } },
      },
    },
  },
  plugins: [require("@gluestack-ui/nativewind-utils/tailwind-plugin")],
};
export default config;
