import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  // Deudas (7.1): el resto de la app lee deudas por useResumenDeudas (P5) y nunca importa los
  // componentes internos; adentro solo se usan ui, hooks, services, types, utils, lib, data y la
  // tarjeta de billetera canónica.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/components/deudas/**', 'src/pages/app/deudas/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^@/components/deudas(/|$)|/deudas/',
          message: 'Los componentes de deudas son internos: usá el hook useResumenDeudas.',
        }],
      }],
    },
  },
  {
    files: ['src/components/deudas/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          regex: '^@/(pages|router|context)(/|$)|^@/components/(?!ui(/|$)|billeteras/BilleteraCard$)',
          message: 'components/deudas usa solo ui, hooks, services, types, utils, lib y data.',
        }],
      }],
    },
  },
])
