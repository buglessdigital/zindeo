// Tasarım sistemi — TEK KAYNAK.
//
// Hem tailwind.config.js (CommonJS, build zamanı) hem de lib/theme.ts
// (uygulama içi, tipli) buradan okur. Renkleri iki yerde tutmayın:
// ikisi zamanla ayrışır ve hangisinin doğru olduğu belirsizleşir.

const colors = {
  // PRD Bölüm 4
  slate: "#121824", // Koyu Arduvaz — ana zemin
  lime: "#CCFF00", // Elektrik Yeşili — vurgu / birincil aksiyon

  // Zemin üstü katmanlar
  surface: "#1A2130", // kart / input zemini
  surfaceAlt: "#232B3C", // basılı hâl, ayırıcı
  border: "#2E3849",

  // Metin
  ink: "#FFFFFF",
  inkMuted: "#8A93A3",
  inkFaint: "#5A6474",

  // Durum
  danger: "#FF4D4F",
  success: "#37D67A",
  warning: "#FFB020",

  // Vurgu üstü metin (lime zeminde beyaz okunmuyor)
  onLime: "#121824",
};

const radius = {
  sm: 8,
  md: 12,
  card: 16,
  pill: 999,
};

const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

module.exports = { colors, radius, spacing };
