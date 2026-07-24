# Zindeo App — Proje İskeleti

Bu klasör, Zindeo (Pt Sporcu Projesi) mobil uygulamasının başlangıç iskeletidir.
Teknik yığın: **Expo + React Native + TypeScript**, **NativeWind (Tailwind)**,
**Supabase**, **Expo Router**, **TanStack Query**, **Zustand**.

Bu dosyalar bir sandbox ortamında elle hazırlandı (npx create-expo-app ağ/süre
kısıtı nedeniyle burada çalıştırılamadı). Kendi bilgisayarınızda aşağıdaki
adımlarla projeyi ayağa kaldırabilirsiniz.

## 1. Kurulum

```bash
cd zindeo_app
npm install
```

`package.json`'daki sürümler yaklaşık/güncel Expo SDK'ya göre seçildi. İlk
`npm install` sonrası sürüm uyumsuzluğu çıkarsa şunu çalıştırın — Expo,
React Native ile uyumlu doğru sürümlere otomatik sabitler:

```bash
npx expo install --fix
```

## 2. Ortam değişkenleri

`.env.example` dosyasını `.env` olarak kopyalayıp Supabase proje bilgilerinizi girin:

```bash
cp .env.example .env
```

Supabase projesi henüz yoksa [supabase.com](https://supabase.com) üzerinden
yeni proje oluşturup URL ve anon key'i `.env`'e yapıştırın.

## 3. Çalıştırma

```bash
npx expo start
```

Açılan QR kodu Expo Go uygulamasıyla okutarak telefonunuzda, ya da
`i` / `a` tuşlarıyla iOS/Android simülatöründe açabilirsiniz (simülatörler
için Xcode / Android Studio kurulu olmalı).

## 4. Klasör yapısı

```
app/
  _layout.tsx           kök layout (QueryClient, StatusBar)
  index.tsx             splash → onboarding yönlendirmesi (F-001)
  (auth)/                Ortak Kimlik Doğrulama modülü (F-001–F-004)
  (athlete)/              Sporcu Modülü (F-010–F-016)
  (trainer)/              PT Modülü (F-020–F-026, F-031, F-041)
lib/
  supabase.ts            Supabase client
  theme.ts                Renk/köşe sabitleri (PRD tasarım sistemi)
types/
  index.ts                Ortak TS tipleri (Supabase şeması netleşince
                          `supabase gen types typescript` ile değiştirilecek)
```

Her ekran dosyasının başında, `zindeo_ozellikler.md` dosyasındaki özellik
ID'sine (F-0xx) referans yorum satırı var — böylece hangi placeholder'ın
hangi özelliğe karşılık geldiği net.

## 5. Sırada ne var

1. Supabase projesini oluşturun, `profiles`, `trainers`, `athletes`,
   `work_locations`, `bookings`, `subscriptions` gibi temel tabloları kurun.
2. `(auth)` akışını gerçek Supabase Auth (sosyal giriş) ile bağlayın.
3. Rol bazlı yönlendirmeyi (`athlete` / `trainer`) `app/index.tsx`'te
   session kontrolüyle tamamlayın.
4. Placeholder ekranları sırayla gerçek UI/veri ile doldurun — önerilen
   sıra: Auth → PT profil/CRM → Sporcu arama/harita → Rezervasyon → Finans.

## Notlar

- Bu proje bir monorepo'nun parçası olabilir (web tarafındaki Next.js ile
  Supabase tiplerini ve iş mantığını paylaşmak için Turborepo/Nx
  değerlendirilebilir), ama MVP aşamasında tek başına bağımsız çalışacak
  şekilde kuruldu.
- Mobil derleme/simülatör bu ortamda çalıştırılamaz; tüm build/test
  adımları kendi makinenizde yapılmalı.
