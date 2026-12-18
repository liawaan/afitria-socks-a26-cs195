/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: 'var(--p-ink)',
        muted: 'var(--p-muted)',
        action: 'var(--p-action)',
        danger: 'var(--p-danger)',
      },
      fontFamily: {
        display: 'var(--font-display)',
        body: 'var(--font-text)',
      },
    },
  },
  plugins: [],
}
