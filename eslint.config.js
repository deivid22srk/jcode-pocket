const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  ...expoConfig,
  {
    ignores: ['dist/', 'android/', 'ios/', 'tools/', '.expo/', 'jcode/'],
  },
];
