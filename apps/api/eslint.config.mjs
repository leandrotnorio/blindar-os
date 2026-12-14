import base from '@blindar/config/eslint';
import globals from 'globals';

export default [
  ...base,
  {
    languageOptions: {
      globals: { ...globals.node, ...globals.jest },
    },
    rules: {
      // A injeção de dependências do NestJS lê os tipos dos construtores em tempo de execução;
      // trocar esses imports por "import type" quebraria a injeção.
      '@typescript-eslint/consistent-type-imports': 'off',
      // Módulos e controllers do Nest são classes decoradas sem membros próprios.
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
];
