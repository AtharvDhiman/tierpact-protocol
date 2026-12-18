import { BrowserProvider, sha256 } from 'ethers'
import { TierPact } from './client'
import { parseManifest } from './evidence'
import { Problem, checkNetwork, insist, openRpc, type Provider, type Sent } from './safety'

const basePath = import.meta.env?.BASE_URL ?? '/'
const workerPath = basePath + 'zama/encrypt.worker.js'
const wasmDigest = '0xecd1841ad42226629c1a665ba784e073f2e780137f7986b00088c9227acb9760'
let loaded: Promise<void> | undefined
export async function initBrowserCrypto(): Promise<void> {
  if (loaded) return loaded
  loaded = (async () => {
    insist(
      globalThis.isSecureContext && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined',
      'Encryption needs a secure origin with Worker and WebAssembly support.',
    )
    const [response] = await Promise.all([
      fetch(basePath + 'zama/tfhe.wasm', { signal: AbortSignal.timeout(30000) }),
      import('@zama-fhe/sdk/web'),
    ])
    insist(
      response.ok && response.headers.get('content-type')?.includes('application/wasm'),
      'WASM file unavailable or incorrectly served.',
    )
    const bytes = await response.arrayBuffer()
    insist(
      sha256(new Uint8Array(bytes)) === wasmDigest,
      'Unexpected encryption module version. Reload this page.',
    )
    await WebAssembly.compile(bytes)
    // Pin this startup handshake to the same web worker used for real input encryption.
    const worker = new Worker(workerPath, { type: 'module' })
    try {
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Problem('Encryption worker timed out. Reload and retry.')),
          15000,
        )
        worker.onmessage = (e) => {
          if (e.data === 'zama-encrypt-worker-ready') {
            clearTimeout(timeout)
            resolve()
          }
        }
        worker.onerror = () => {
          clearTimeout(timeout)
          reject(new Problem('Encryption worker unavailable. Check browser support.'))
        }
      })
    } finally {
      worker.terminate()
    }
  })().catch((e) => {
    loaded = undefined
    throw e
  })
  return loaded
}

export async function loadWeb() {
  await initBrowserCrypto()
  const { web } = await import('@zama-fhe/sdk/web')
  return web({ offloadEncrypt: true, offloadWorker: workerPath, timeout: 90000 })
}

export async function browserClient(options: { wallet?: Provider; onHash?: Sent } = {}) {
  const { wallet, onHash } = options
  if (wallet) checkNetwork(await wallet.request({ method: 'eth_chainId' }))
  if (import.meta.env?.MODE === 'github' && !import.meta.env.PROJECT_HAS_MANIFEST) {
    throw new Problem('Not deployed. No BSC testnet manifest is available yet.')
  }
  const response = await fetch(basePath + 'deployments/97.json', {
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  })
  const manifest = parseManifest(response.ok ? await response.json().catch(() => null) : null)
  const rpc = await openRpc()
  try {
    if (!wallet) return await TierPact.connect(manifest, rpc, loadWeb)
    const accounts = await wallet.request({ method: 'eth_accounts' })
    insist(
      Array.isArray(accounts) && typeof accounts[0] === 'string',
      'Connect a dedicated BSC testnet account.',
    )
    const signer = await new BrowserProvider(wallet, 97).getSigner(accounts[0])
    return await TierPact.connect(manifest, rpc, loadWeb, {
      rpc,
      signer,
      account: accounts[0],
      wallet,
      onHash,
    })
  } catch (e) {
    rpc.destroy()
    throw e
  }
}
