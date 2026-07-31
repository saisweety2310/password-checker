/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: "#080C14",
          card: "rgba(13, 20, 35, 0.75)",
          border: "#1E293B",
          cyan: "#00F0FF",
          emerald: "#10B981",
          rose: "#F43F5E",
          amber: "#F59E0B",
          purple: "#A855F7"
        }
      },
      backgroundImage: {
        'cyber-grid': "radial-gradient(circle, rgba(16, 185, 129, 0.05) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
}
