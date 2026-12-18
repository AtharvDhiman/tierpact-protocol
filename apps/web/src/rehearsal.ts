import type { Client } from './session'
export async function makeRehearsal(role: number): Promise<Client> {
  const call = async (method: string, args: unknown[] = []) => {
    const response = await fetch('/__rehearsal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, role, args }, (_, x) => (typeof x === 'bigint' ? x.toString() : x)),
    })
    if (!response.ok)
      throw Error('Local contract refused this call. Check the account, chain time and permissions.')
    return JSON.parse(await response.text(), (_, v) =>
      v && typeof v === 'object' && 'uint' in v ? BigInt(v.uint) : v,
    )
  }
  const account = await call('account')
  return new Proxy({ account } as Client, {
    get: (_, key) =>
      key === 'account'
        ? account
        : key === 'then'
          ? undefined
          : (...args: unknown[]) => call(String(key), args),
  })
}
