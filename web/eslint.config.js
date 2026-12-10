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
    rules: {
      'react-refresh/only-export-components': 'off',
      // Every text on screen comes from src/i18n, ready to translate.
      'no-restricted-syntax': ['error',
        { selector: 'JSXText[value=/[A-Za-zÀ-ÿ]/]', message: 'Text on screen goes in src/i18n: use t(...).' },
        { selector: 'JSXAttribute[name.name=/^(placeholder|title|alt|aria-label)$/] > Literal[value=/[A-Za-zÀ-ÿ]/]', message: 'Text on screen goes in src/i18n: use t(...).' },
        // Every colour comes from src/theme/tokens.css.
        { selector: 'Literal[value=/#[0-9a-fA-F]{3,8}\\b|\\b(rgb|hsl|oklch)\\(/]', message: 'Colours go in src/theme/tokens.css.' },
      ],
    },
  },
])
