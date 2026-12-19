/** @type {import('tailwindcss').Config} */
// Colours resolve to CSS custom properties defined in src/styles/index.css.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        canvas: token("canvas"),
        surface: token("surface"),
        raised: token("raised"),
        ink: token("ink"),
        muted: token("muted"),
        faint: token("faint"),
        rule: token("rule"),
        teal: token("teal"),
        lavender: token("lavender"),
        amber: token("amber"),
        danger: token("danger"),
        mauve: token("mauve"),
        champagne: token("champagne"),
        sky: token("sky"),
        gold: token("gold"),
        rose: token("rose"),
        accent: token("accent"),
        "accent-2": token("accent-2"),
      },
      // Nothing is set smaller than 15px.
      fontSize: { xs: ["0.9375rem", "1.5"], sm: ["1rem", "1.6"], base: ["1.0625rem", "1.65"], lg: ["1.1875rem", "1.6"], xl: ["1.3125rem", "1.5"] },
      fontFamily: {
        // Each web font is followed by a metric-matched local fallback (see
        // src/styles/index.css) so the swap does not shift the layout.
        serif: ['"Bellefair"', '"Bellefair Fallback"', "Georgia", "serif"],
        sub: ['"Bellefair"', "Georgia", "serif"],
        sans: ['"Manrope Variable"', '"Manrope Fallback"', "system-ui", "sans-serif"],
        label: ['"Manrope Variable"', '"Manrope Fallback"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
        // Code excerpts use the same mono face as command lines.
        code: ['"IBM Plex Mono"', "ui-monospace", '"Cascadia Code"', "Consolas", "Menlo", '"Liberation Mono"', "monospace"],
      },
      maxWidth: {
        prose: "68ch",
        page: "104rem",
      },
      letterSpacing: {
        label: "0.08em",
      },
    },
  },
  plugins: [],
};
