const { getDefaultConfig } = require('expo/metro-config');
const config = getDefaultConfig(__dirname);
// Compatibilidade do Firebase JS SDK com o Metro
config.resolver.sourceExts.push('cjs');
config.resolver.unstable_enablePackageExports = false;
module.exports = config;
