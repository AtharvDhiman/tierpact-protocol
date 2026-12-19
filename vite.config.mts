import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'
import { guideProofs } from './scripts/guide-proofs'
const headers = Object.fromEntries(
  readFileSync('apps/web/public/_headers', 'utf8')
    .split('\n')
    .slice(1, 6)
    .map((line) =>
      line
        .trim()
        .split(/: (.*)/)
        .slice(0, 2),
    ),
)
const config = defineConfig({
  root: 'apps/web',
  plugins: [
    react(),
    {
      name: 'tierpact-exclude-forge-relayer',
      enforce: 'pre',
      transform(_code, id) {
        // The SDK ships an optional Forge simulator with public test signing fixtures.
        // The browser uses only the network relayer. Rehearsal uses Hardhat in Node.
        if (
          !id
            .replaceAll('\\', '/')
            .endsWith('/node_modules/@fhevm/sdk/_esm/core/modules/relayer/cleartext/mock.js')
        )
          return
        return {
          code: "export function relayerModule() { throw new Error('Cleartext relayer disabled in web builds') }",
          map: null,
        }
      },
    },
  ],
  build: { outDir: '../../dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 6000 },
  server: {
    host: '127.0.0.1',
    fs: {
      deny: ['**/.env*', '**/.local/**', '**/*.keystore', '**/*.dpapi', '**/*.{crt,pem,key}', '**/.git/**'],
    },
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
  preview: { host: '127.0.0.1', headers },
  optimizeDeps: {
    include: ['ethers', 'react-dom/client', 'react-router-dom', 'lucide-react'],
    exclude: ['@zama-fhe/sdk', '@fhevm/sdk'],
  },
})
export default defineConfig(({ mode }) => ({
  ...config,
  define: {
    'import.meta.env.PROJECT_HAS_MANIFEST': JSON.stringify(existsSync('deployments/97.json')),
    'import.meta.env.PROJECT_VIDEO': JSON.stringify(process.env.TP_OMIT_VIDEO !== '1'),
    'import.meta.env.PROJECT_PROOFS': JSON.stringify(mode === 'rehearsal' ? [] : guideProofs()),
  },
}))
