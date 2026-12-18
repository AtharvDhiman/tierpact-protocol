import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/ui',
  workers: 1,
  timeout: 100000,
  expect: { timeout: 15000 },
  use: {
    baseURL: 'http://127.0.0.1:4196',
    browserName: 'chromium',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'off',
    screenshot: 'off',
  },
  reporter: 'list',
  webServer: [
    { command: 'npm run preview -- --port 4196 --strictPort', url: 'http://127.0.0.1:4196', timeout: 60000 },
    {
      command: 'npx hardhat test --no-compile scripts/rehearsal.cjs',
      url: 'http://127.0.0.1:4197',
      env: { REHEARSAL_PORT: '4197' },
      timeout: 120000,
    },
  ],
})
