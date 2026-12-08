import { defineConfig } from '@playwright/test'

const BASE_URL = process.env.E2E_BASE_URL ?? 'http://localhost:3000'

const signedIn = {
  dependencies: ['setup'],
  use: { storageState: 'e2e/.auth/user.json' }
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL: BASE_URL,
    navigationTimeout: 60_000,
    trace: 'retain-on-failure'
  },
  expect: { timeout: 10_000 },
  projects: [
    { name: 'setup', testMatch: /global\.setup\.ts/ },
    ...(['light', 'dark'] as const).flatMap(colorScheme => [
      { name: `mobile-${colorScheme}`, ...signedIn, use: { ...signedIn.use, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme } },
      { name: `tablet-${colorScheme}`, ...signedIn, use: { ...signedIn.use, viewport: { width: 768, height: 1024 }, colorScheme } },
      { name: `desktop-${colorScheme}`, ...signedIn, use: { ...signedIn.use, viewport: { width: 1280, height: 800 }, colorScheme } }
    ])
  ],
  webServer: {
    command: 'npm run dev',
    url: BASE_URL,
    reuseExistingServer: true
  }
})
