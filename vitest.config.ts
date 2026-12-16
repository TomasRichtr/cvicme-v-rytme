import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['shared/**/*.spec.ts', 'i18n/**/*.spec.ts', 'server/**/*.spec.ts']
  }
})
