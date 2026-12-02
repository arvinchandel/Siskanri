/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#FBF9F4",
          100: "#F7F5EE",
          200: "#EFECE2",
          300: "#E4DEC9"
        },
        ink: {
          DEFAULT: "#111827",
          muted: "#374151",
          soft: "#4B5563"
        },
        skyhalftone: {
          DEFAULT: "#1868C8",
          deep: "#1252A3",
          light: "#2F82DE",
          cloud: "#F7F9FC"
        },
        pastel: {
          yellow: "#FDE47F",
          pink: "#FAD0E6",
          sage: "#A7BE73",
          mint: "#A8DF8E",
          blue: "#B4C8EE",
          coral: "#E14D4A",
          amber: "#FCEB78"
        }
      },
      fontFamily: {
        display: [
          '"Pixelify Sans"',
          '"Silkscreen"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gurmukhi"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          '"Noto Sans Bengali"',
          '"Noto Sans Gujarati"',
          '"Noto Sans Kannada"',
          '"Noto Sans Malayalam"',
          "sans-serif"
        ],
        pixel: ['"Silkscreen"', '"Pixelify Sans"', "monospace"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
        sans: [
          '"Plus Jakarta Sans"',
          '"Inter"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gurmukhi"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          '"Noto Sans Bengali"',
          '"Noto Sans Gujarati"',
          '"Noto Sans Kannada"',
          '"Noto Sans Malayalam"',
          "system-ui",
          "sans-serif"
        ]
      },
      boxShadow: {
        pixel: "4px 4px 0px #111827",
        "pixel-sm": "2px 2px 0px #111827",
        "pixel-lg": "6px 6px 0px #111827",
        "pixel-white": "4px 4px 0px #FFFFFF"
      },
      borderWidth: {
        1.5: "1.5px",
        2: "2px",
        3: "3px"
      }
    }
  },
  plugins: []
};
