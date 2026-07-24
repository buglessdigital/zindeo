// Android (Google Maps) için koyu tema stili — uygulamanın koyu arduvaz
// zeminiyle uyumlu. iOS'ta Apple Maps userInterfaceStyle="dark" ile kendi
// koyu temasını kullandığı için bu stil yalnızca Android'de uygulanır.
//
// Not: customMapStyle yalnızca PROVIDER_GOOGLE ile çalışır; Apple Maps yok sayar.

export const darkMapStyle = [
  { elementType: "geometry", stylers: [{ color: "#1a2130" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#121824" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8a93a3" }] },
  {
    featureType: "administrative",
    elementType: "geometry",
    stylers: [{ color: "#2e3849" }],
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#5a6474" }],
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#16241b" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#232b3c" }],
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#8a93a3" }],
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#2e3849" }],
  },
  {
    featureType: "transit",
    elementType: "labels.text.fill",
    stylers: [{ color: "#5a6474" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#0d1420" }],
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#5a6474" }],
  },
];
