// Supabase Auth hatalarını kullanıcıya gösterilebilir Türkçe metne çevirir.
//
// Neden gerekli: supabase-js bazı durumlarda mesajı boş ya da "{}" olarak
// döndürebiliyor (ör. sunucudan beklenmeyen gövde gelirse). Ham mesajı ekrana
// basmak hem anlamsız hem de İngilizce; bu yüzden tek kapıdan geçiriyoruz.

const MAP: Record<string, string> = {
  invalid_credentials: "E-posta veya şifre hatalı.",
  email_not_confirmed:
    "E-posta adresin henüz doğrulanmamış. Gelen kutunu kontrol et.",
  user_already_exists: "Bu e-posta ile zaten bir hesap var.",
  weak_password: "Şifre çok zayıf. Daha uzun bir şifre dene.",
  over_email_send_rate_limit:
    "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.",
  validation_failed: "Girdiğin bilgiler geçersiz.",
};

/** İçi boş / anlamsız mesajları ("", "{}", "[object Object]") ayıklar. */
function isUseless(msg: string): boolean {
  const t = msg.trim();
  return t === "" || t === "{}" || t === "[]" || t === "[object Object]";
}

export function authErrorMessage(e: unknown): string {
  const fallback = "Bir şeyler ters gitti. Lütfen tekrar dene.";

  if (!e || typeof e !== "object") return fallback;

  const err = e as { code?: string; message?: string; status?: number };

  if (err.code && MAP[err.code]) return MAP[err.code];

  if (err.status === 500) {
    return "Sunucuya şu an ulaşılamıyor. Biraz sonra tekrar dene.";
  }

  const msg = typeof err.message === "string" ? err.message : "";
  if (isUseless(msg)) return fallback;

  // supabase-js bazı yaygın hataları yalnızca İngilizce metinle döndürüyor
  const lower = msg.toLowerCase();
  if (lower.includes("invalid login credentials")) return MAP.invalid_credentials;
  if (lower.includes("email not confirmed")) return MAP.email_not_confirmed;
  if (lower.includes("already registered")) return MAP.user_already_exists;
  if (lower.includes("network") || lower.includes("fetch")) {
    return "İnternet bağlantını kontrol et.";
  }

  return msg;
}
