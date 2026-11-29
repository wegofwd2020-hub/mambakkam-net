// Tailwind via PostCSS directly. Replaces @astrojs/tailwind, which has no
// Astro 7 peer range. The integration only registered these two plugins
// (applyBaseStyles was off), so behaviour is unchanged.
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
