import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import reactPerf from 'eslint-plugin-react-perf'
import sonarjs from 'eslint-plugin-sonarjs'

// 🔥 Flag para lint estricto (calidad / optimización)
const isStrictLint = process.env.STRICT_LINT === 'true'

export default defineConfig(
  // =============================
  // 1️⃣ Ignorados
  // =============================
  {
    ignores: ['dist', 'build', '.react-router', 'node_modules'],
  },

  // =============================
  // 2️⃣ Config general TS / React
  // =============================
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'react-perf': reactPerf,
      sonarjs,
    },
    rules: {
      // =============================
      // React hooks
      // =============================
      ...reactHooks.configs.recommended.rules,
      // Regla nueva de eslint-plugin-react-hooks v7 (React Compiler). El código
      // existente la incumple en varios hooks; se deja como warning salvo en
      // lint estricto para no reescribir lógica fuera del alcance.
      'react-hooks/set-state-in-effect': isStrictLint ? 'error' : 'warn',

      // =============================
      // SonarJS (code smells reales)
      // =============================
      ...sonarjs.configs.recommended.rules,
      'sonarjs/no-nested-functions': isStrictLint ? 'error' : 'off',
      'sonarjs/no-commented-code': isStrictLint ? 'error' : 'off',
      'sonarjs/todo-tag': isStrictLint ? 'error' : 'off',
      'sonarjs/no-nested-conditional': isStrictLint ? 'error' : 'warn',
      'sonarjs/slow-regex': 'off',

      // =============================
      // Ajustes de reglas TS
      // =============================
      '@typescript-eslint/no-namespace': isStrictLint ? 'error' : 'warn',
      '@typescript-eslint/ban-ts-comment': [
        isStrictLint ? 'error' : 'warn',
        {
          'ts-ignore': true,
          'ts-expect-error': true,
        },
      ],

      // =============================
      // Variables no usadas
      // =============================
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],

      // =============================
      // Deuda técnica controlada
      // =============================
      '@typescript-eslint/no-explicit-any': isStrictLint ? 'error' : 'warn',

      // =============================
      // Fast refresh (React / Remix)
      // =============================
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],

      // =============================
      // Performance / buenas prácticas JSX
      // =============================
      'react-perf/jsx-no-new-function-as-prop': isStrictLint ? 'error' : 'warn',
      'react-perf/jsx-no-new-object-as-prop': isStrictLint ? 'error' : 'warn',
      'react-perf/jsx-no-new-array-as-prop': isStrictLint ? 'error' : 'warn',
    },
  },

  // =============================
  // 3️⃣ Overrides SOLO para Remix
  // =============================
  {
    files: ['app/routes/**/*.{ts,tsx}', 'app/root.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
      'react-perf/jsx-no-new-object-as-prop': 'off',
    },
  },
)
