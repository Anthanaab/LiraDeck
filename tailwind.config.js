/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Palette LIRA — sombre, accents cyan/ambre type cockpit
        lira: {
          bg: '#0a0e14',
          panel: '#111722',
          border: '#1e293b',
          accent: '#22d3ee',
          accent2: '#f59e0b',
          text: '#e2e8f0',
          muted: '#64748b'
        }
      },
      fontFamily: {
        mono: ['Consolas', 'Cascadia Code', 'monospace']
      }
    }
  },
  plugins: []
}
