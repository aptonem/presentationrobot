import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f4ff",
          100: "#dce5ff",
          500: "#4b6bff",
          600: "#3c57e6",
          700: "#3046bd"
        }
      },
      boxShadow: {
        card: "0 12px 30px -18px rgba(21, 46, 128, 0.35)"
      }
    }
  },
  plugins: []
};

export default config;
