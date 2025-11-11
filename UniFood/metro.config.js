const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Configurar el resolver para reconocer el alias @
config.resolver = {
  ...config.resolver,
  alias: {
    '@': path.resolve(__dirname),
  },
  extraNodeModules: {
    '@': path.resolve(__dirname),
  },
};

module.exports = config;

