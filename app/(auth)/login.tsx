import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { router } from "expo-router";
import { Screen } from "@/components/ui/Screen";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/ui/Logo";
import { supabase } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/auth-errors";

// F-003: Kimlik doğrulama.
//
// Sosyal giriş (Google/Apple) Supabase projesinde HENÜZ KAPALI — açmak için
// Google Cloud Console / Apple Developer'dan client ID+secret alınıp
// Dashboard → Authentication → Providers'a girilmeli. O yüzden butonlar
// görünür ama devre dışı; e-posta akışı şu an tam çalışıyor.

type Mode = "signIn" | "signUp";

export default function Login() {
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const isSignUp = mode === "signUp";

  const submit = async () => {
    setError(null);

    if (!email.trim() || !password) {
      setError("E-posta ve şifre gerekli.");
      return;
    }
    if (isSignUp && password.length < 6) {
      setError("Şifre en az 6 karakter olmalı.");
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          // handle_new_user trigger'ı bunu profiles.full_name'e yazıyor
          options: { data: { full_name: fullName.trim() || null } },
        });
        if (err) throw err;

        // E-posta doğrulaması açıksa oturum gelmez; kullanıcıyı bilgilendir.
        if (!data.session) {
          setSentTo(email.trim());
          return;
        }
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
      }

      // Köke dön: app/index.tsx role göre dağıtır. Yönlendirme mantığı tek
      // yerde kalsın diye hedefi burada hesaplamıyoruz.
      router.replace("/");
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <Screen>
        <View className="flex-1 items-center justify-center">
          <Logo size={72} />
          <Text className="text-ink text-2xl font-bold text-center mt-xl">
            E-postanı kontrol et
          </Text>
          <Text className="text-inkMuted text-base text-center mt-md leading-6">
            {sentTo} adresine bir doğrulama bağlantısı gönderdik. Bağlantıya
            tıkladıktan sonra giriş yapabilirsin.
          </Text>
          <View className="mt-xl w-full">
            <Button
              label="Girişe dön"
              variant="secondary"
              onPress={() => {
                setSentTo(null);
                setMode("signIn");
              }}
            />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View className="flex-1 justify-center py-xl">
        <View className="items-center mb-xxl">
          <Logo size={64} withWordmark />
        </View>

        <Text className="text-ink text-2xl font-bold mb-xs">
          {isSignUp ? "Hesap oluştur" : "Tekrar hoş geldin"}
        </Text>
        <Text className="text-inkMuted text-base mb-lg">
          {isSignUp
            ? "Birkaç saniye sürer."
            : "Kaldığın yerden devam et."}
        </Text>

        {isSignUp ? (
          <View className="mb-md">
            <Input
              label="Ad Soyad"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              textContentType="name"
              placeholder="Adın ve soyadın"
            />
          </View>
        ) : null}

        <View className="mb-md">
          <Input
            label="E-posta"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder="ornek@eposta.com"
          />
        </View>

        <View className="mb-lg">
          <Input
            label="Şifre"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            textContentType={isSignUp ? "newPassword" : "password"}
            placeholder="••••••••"
            hint={isSignUp ? "En az 6 karakter" : undefined}
            error={error ?? undefined}
          />
        </View>

        <Button
          label={isSignUp ? "Hesap oluştur" : "Giriş yap"}
          onPress={submit}
          loading={loading}
        />

        <Pressable
          onPress={() => {
            setMode(isSignUp ? "signIn" : "signUp");
            setError(null);
          }}
          className="py-md items-center"
        >
          <Text className="text-inkMuted text-base">
            {isSignUp ? "Zaten hesabın var mı? " : "Hesabın yok mu? "}
            <Text className="text-lime font-semibold">
              {isSignUp ? "Giriş yap" : "Kayıt ol"}
            </Text>
          </Text>
        </Pressable>

        {/* Sosyal giriş — sağlayıcı kimlik bilgileri girilince açılacak */}
        <View className="flex-row items-center my-lg">
          <View className="flex-1 h-px bg-border" />
          <Text className="text-inkFaint text-sm mx-md">veya</Text>
          <View className="flex-1 h-px bg-border" />
        </View>

        <View className="gap-sm">
          <Button label="Google ile devam et" variant="secondary" disabled />
          <Button label="Apple ile devam et" variant="secondary" disabled />
        </View>
        <Text className="text-inkFaint text-sm text-center mt-sm">
          Sosyal giriş yakında
        </Text>
      </View>
    </Screen>
  );
}
