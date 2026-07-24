// Bare "MapScreen" modülü yalnızca platforma özel dosyalar olarak var
// (.native / .web). Metro bunları çözer; bu bildirim TypeScript'e modülün
// bir React bileşenini varsayılan dışa aktardığını söyler.
import type { ComponentType } from "react";
declare const MapScreen: ComponentType;
export default MapScreen;
