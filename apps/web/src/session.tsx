import { useCallback, useContext, createContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useMatch } from 'react-router-dom'
import type { TierPact, Provider } from '../../../packages/sdk'
export const local = import.meta.env.MODE === 'rehearsal'
export type Client = Pick<TierPact, keyof TierPact> & { skip?: (id: number, until: string) => Promise<void> }
export type Wallet = Provider & {
  on?: (k: string, fn: () => void) => void
  removeListener?: (k: string, fn: () => void) => void
}
export const short = (s: string) => s.slice(0, 6) + '…' + s.slice(-4)
export const explorer = 'https://testnet.bscscan.com'
export const roles = ['Seller', 'Buyer A', 'Buyer B', 'Buyer C', 'Visitor']
// Pause wallet access on the reported site until the URL classification is resolved.
export const walletPaused = window.location.hostname.replace(/\.$/, '') === 'tierpact-protocol.vercel.app'
const wallet = () => walletPaused ? undefined : (window as Window & { ethereum?: Wallet }).ethereum
export const money = (n: bigint, d: number) => {
  const scale = 10n ** BigInt(d)
  const tail = (n % scale).toString().padStart(d, '0').replace(/0+$/, '')
  return (n / scale).toLocaleString('en-US') + (tail ? '.' + tail : '')
}
type State = {
  client?: Client
  epoch: number
  role: number
  error: string
  loading: boolean
  wrong: boolean
  hash: string
  addr: string
}
const initial: State = { epoch: 0, role: 0, error: '', loading: false, wrong: false, hash: '', addr: '' }
type Session = State & {
  open: (action?: 'connect' | 'switch' | 'refresh' | 'forget', role?: number) => Promise<void>
  isCurrent: (n: number) => boolean
}
const Context = createContext<Session | undefined>(undefined)
export function useSession() {
  const value = useContext(Context)
  if (!value) throw Error('Missing session')
  return value
}
export function SessionProvider({ children }: { children: ReactNode }) {
  const guide = !!useMatch('/verify/guide')
  const [state, set] = useState(initial)
  const key = useRef(0)
  const chosen = useRef(0)
  const authorizing = useRef(false)
  const attached = useRef(false)
  const current = useCallback((n: number) => n === key.current, [])
  const open = useCallback(
    async (action: 'connect' | 'switch' | 'refresh' | 'forget' = 'refresh', role = chosen.current) => {
      const epoch = ++key.current
      chosen.current = role
      if (action === 'forget') attached.current = false
      set({ ...initial, epoch, role, loading: true })
      const patch = (p: Partial<State>) => {
        if (epoch === key.current) set((old) => (old.epoch === epoch ? { ...old, ...p } : old))
      }
      try {
        if (import.meta.env.MODE === 'rehearsal') {
          const client = await (await import('./rehearsal')).makeRehearsal(role)
          patch({ client, addr: client.account })
          return
        }
        const w = wallet()
        if (action === 'connect' || action === 'switch') {
          if (!w) {
            patch({
              error: walletPaused
                ? 'Wallet access is paused. MetaMask flagged this site.'
                : 'No injected wallet detected. Install a test wallet or use Explore without one.',
            })
            return
          }
          authorizing.current = true
          try {
            if (action === 'switch')
              await w.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x61' }] })
            await w.request({ method: 'eth_requestAccounts' })
          } finally {
            authorizing.current = false
          }
          if (epoch !== key.current) return
          attached.current = true
        }
        if (attached.current && w) {
          const a = (await w.request({ method: 'eth_accounts' })) as string[]
          if (!a?.length) {
            attached.current = false
          } else if (BigInt(String(await w.request({ method: 'eth_chainId' }))) !== 97n) {
            patch({
              wrong: true,
              error: 'Unsupported network. Switch to BSC Testnet (97) before using TierPact.',
            })
            return
          } else patch({ addr: a[0] })
        }
        const { browserClient } = await import('../../../packages/sdk')
        const client = await browserClient({
          wallet: attached.current ? w : undefined,
          onHash: (hash) => patch({ hash }),
        })
        patch({ client })
      } catch (e) {
        if (local) patch({ error: 'Local chain unavailable. Start the rehearsal server and retry.' })
        else patch({ error: (await import('../../../packages/sdk')).explainError(e) })
      } finally {
        patch({ loading: false })
      }
    },
    [],
  )
  useEffect(() => {
    // A fresh guide visit needs no provider. Keep listening for changes to an existing session.
    if (local || (guide && !attached.current && !authorizing.current)) return
    const w = wallet()
    // An extension can fire accountsChanged synchronously inside eth_requestAccounts.
    // The pending authorization already cleared the previous view and will reread both fields.
    const changed = () => {
      if (!authorizing.current) void open('refresh')
    }
    const disconnect = () => void open('forget')
    w?.on?.('accountsChanged', changed)
    w?.on?.('chainChanged', changed)
    w?.on?.('disconnect', disconnect)
    return () => {
      w?.removeListener?.('accountsChanged', changed)
      w?.removeListener?.('chainChanged', changed)
      w?.removeListener?.('disconnect', disconnect)
    }
  }, [open, guide])
  return <Context.Provider value={{ ...state, open, isCurrent: current }}>{children}</Context.Provider>
}
