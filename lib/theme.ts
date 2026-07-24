// Tasarım sistemi — tipli erişim.
//
// Değerler lib/tokens.js'ten gelir; tailwind.config.js de AYNI dosyayı okur.
// Renk eklemek/değiştirmek için tokens.js'i düzenleyin — buraya elle değer
// yazarsanız Tailwind sınıflarıyla ayrışır.
//
// Bu dosya className'in kullanılamadığı yerler içindir: navigasyon teması,
// StatusBar, ActivityIndicator gibi ham renk isteyen API'ler.

import * as tokens from "./tokens";

export const colors: {
  slate: string;
  lime: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  ink: string;
  inkMuted: string;
  inkFaint: string;
  danger: string;
  success: string;
  warning: string;
  onLime: string;
} = tokens.colors;

export const radius: {
  sm: number;
  md: number;
  card: number;
  pill: number;
} = tokens.radius;

export const spacing: {
  xs: number;
  sm: number;
  md: number;
  lg: number;
  xl: number;
  xxl: number;
} = tokens.spacing;
