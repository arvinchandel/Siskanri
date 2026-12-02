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
          DEFAULT: "#1A1A1A",
          muted: "#4F4D46",
          soft: "#767268"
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
          coral: "#F25F5C",
          amber: "#FCEB78"
        }
      },
      fontFamily: {
        pixel: [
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
        display: [
          '"Silkscreen"',
          '"Pixelify Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gurmukhi"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          '"Noto Sans Bengali"',
          '"Noto Sans Gujarati"',
          '"Noto Sans Kannada"',
          '"Noto Sans Malayalam"',
          "monospace"
        ],
        arcade: ['"Press Start 2P"', '"Silkscreen"', "monospace"],
        mono: ['"JetBrains Mono"', '"Pixelify Sans"', "monospace"],
        sans: [
          '"Pixelify Sans"',
          '"Space Grotesk"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Gurmukhi"',
          '"Noto Sans Tamil"',
          '"Noto Sans Telugu"',
          '"Noto Sans Bengali"',
          '"Noto Sans Gujarati"',
          '"Noto Sans Kannada"',
          '"Noto Sans Malayalam"',
          "sans-serif"
        ]
      },
      boxShadow: {
        pixel: "4px 4px 0px #1A1A1A",
        "pixel-sm": "2px 2px 0px #1A1A1A",
        "pixel-lg": "6px 6px 0px #1A1A1A",
        "pixel-white": "4px 4px 0px #FFFFFF"
      },
      borderWidth: {
        2: "2px",
        3: "3px"
      }
    }
  },
  plugins: []
};
