import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

// F-001–F-004: Ortak kimlik doğrulama bu client üzerinden yürür.
// Not: Hassas tokenlar için ileride expo-secure-store'a geçirilebilir;
// MVP'de AsyncStorage yeterli.

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Env eksikse ilk sorguda anlaşılmaz bir hata almak yerine burada patlasın.
if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Supabase ortam değişkenleri eksik. .env dosyasında " +
      "EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY tanımlı olmalı " +
      "(değişiklikten sonra Metro'yu --clear ile yeniden başlatın).",
  );
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
