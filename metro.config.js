const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// inlineRem: phones use the same 16 px base as the web, so `h-11` is 44 px everywhere (NativeWind's
// default on phones is 14).
module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
