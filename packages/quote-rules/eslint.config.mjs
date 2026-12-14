import base from '@blindar/config/eslint';
import globals from 'globals';

export default [
  ...base,
  {
    files: ['**/*.spec.ts'],
    languageOptions: { globals: { ...globals.jest } },
  },
];
