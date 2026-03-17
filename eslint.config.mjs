import { defineConfig, globalIgnores } from 'eslint/config'
import { tanstackConfig } from '@tanstack/eslint-config'

export default defineConfig([
  ...tanstackConfig,
  {
    files: ['convex/auth.ts', 'convex/reports.ts'],
    rules: {
      '@typescript-eslint/ban-ts-comment': 'off',
    },
  },
  globalIgnores(['convex/_generated']),
])
