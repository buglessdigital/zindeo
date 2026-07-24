const { colors, radius, spacing } = require("./lib/tokens");

// px sayılarını Tailwind'in beklediği string formatına çevir
const toPx = (obj) =>
  Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, `${v}px`]));

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  // app.json'da userInterfaceStyle: "dark" — uygulama temayı kendisi sabitliyor.
  // Varsayılan 'media' modunda NativeWind temanın elle ayarlanmasına izin vermiyor
  // ve web'de "Cannot manually set color scheme" hatası fırlatıyor.
  darkMode: "class",
  theme: {
    extend: {
      // Renkler lib/tokens.js'ten geliyor — orayı düzenleyin.
      colors,
      borderRadius: toPx(radius),
      spacing: toPx(spacing),
    },
  },
  plugins: [],
};
