// F-012: Harita görünümü.
//
// Gerçek uygulama platforma göre ayrık iki dosyada:
//   MapScreen.native.tsx → react-native-maps ile etkileşimli harita
//   MapScreen.web.tsx     → liste yedeği (maps web'de render etmiyor)
//
// Bu route dosyası yalnızca yeniden dışa aktarır. Harita mantığını doğrudan
// buraya koymak, expo-router route dosyalarını her platformda topladığı için
// react-native-maps'i web bundle'ına sokar ve derlemeyi kırar. Normal bir
// bileşen importunda ise Metro .web/.native çözümlemesini doğru yapar.
export { default } from "@/components/map/MapScreen";
