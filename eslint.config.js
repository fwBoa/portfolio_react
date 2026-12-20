import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    // Code exécuté côté Node : scripts du build, fonctions serveur, couche
    // d'accès aux données importée par les deux mondes. Ces fichiers ont
    // besoin des globales Node (process, Buffer) que la configuration
    // navigateur ci-dessous ne fournit pas.
    files: [
      'scripts/**/*.mjs',
      'api/**/*.js',
      'src/lib/db.js', 'src/lib/files.js', 'src/lib/posts.js', 'src/lib/projects.js',
      'src/entry-server.jsx',
    ],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      react.configs.flat.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/no-unescaped-entities': 'off',
      'no-unused-vars': 'error',
    },
  },
])
