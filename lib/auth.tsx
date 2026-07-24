// F-001–F-004: Oturum ve rol durumu.
//
// Uygulamanın tek doğruluk kaynağı burası. Ekranlar supabase.auth'u
// doğrudan dinlemez, useAuth() üzerinden okur.

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Profile, UserRole } from "@/types";

type AuthState = {
  /** Oturum ve profil ilk kez okunana kadar true — bu sırada splash gösterilir. */
  loading: boolean;
  session: Session | null;
  profile: Profile | null;
  /** Kullanıcı henüz rol seçmediyse null (F-004 bekliyor). */
  role: UserRole | null;
  signOut: () => Promise<void>;
  /** Profil güncellendikten sonra (rol seçimi vb.) yeniden oku. */
  refreshProfile: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.warn("[auth] profil okunamadı:", error.message);
    return null;
  }
  return data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    let active = true;

    // 1) Açılışta kayıtlı oturumu oku
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) {
        setProfile(await fetchProfile(data.session.user.id));
      }
      if (active) setLoading(false);
    });

    // 2) Sonraki değişiklikleri dinle (giriş, çıkış, token yenileme)
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, next) => {
      if (!active) return;
      setSession(next);

      if (!next) {
        setProfile(null);
        return;
      }

      // Profil gelene kadar loading'e dön. Bu OLMADAN oturum set edilir ama
      // profil henüz null olur ve rolü olan kullanıcı bir an rol seçimi
      // ekranına yönlendirilir.
      setLoading(true);
      const p = await fetchProfile(next.user.id);
      if (!active) return;
      setProfile(p);
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      loading,
      session,
      profile,
      role: profile?.role ?? null,
      signOut: async () => {
        await supabase.auth.signOut();
      },
      refreshProfile: async () => {
        if (session) setProfile(await fetchProfile(session.user.id));
      },
    }),
    [loading, session, profile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth, AuthProvider içinde kullanılmalı");
  return ctx;
}
