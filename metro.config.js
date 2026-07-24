// NativeWind v4 zorunlu: global.css bu sarmalayıcı olmadan işlenmez,
// className'ler sessizce çalışmaz.
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
