
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",

  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],

  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",

        surface: "var(--surface)",
        "surface-secondary": "var(--surface-secondary)",

        muted: "var(--muted)",
        border: "var(--border)",

        primary: "var(--primary)",
        "primary-hover": "var(--primary-hover)",
      },

      transitionDuration: {
        400: "400ms",
      },

      boxShadow: {
        glow: "0 0 40px rgba(124, 58, 237, 0.18)",
      },

      backgroundImage: {
        "hero-glow":
          "radial-gradient(ellipse at top, rgba(124, 58, 237, 0.2), transparent 60%)",
      },
    },
  },

  plugins: [],
};
