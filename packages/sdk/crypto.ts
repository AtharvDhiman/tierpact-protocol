import type { RelayerConfig, ZamaSDK } from '@zama-fhe/sdk'
import type { Address, Hex } from 'viem'
import { insist, same, validateSession, type Session } from './safety'

export type LoadRelayer = () => Promise<RelayerConfig>

// Every operation owns a fresh, memory-only permit store. Neither input proofs nor
// transport credentials survive on disk or get silently reused for another purpose.
async function scoped<T>(s: Session, load: LoadRelayer, action: (sdk: ZamaSDK) => Promise<T>) {
  const [{ MemoryStorage, ZamaSDK }, { createConfig }, { bscTestnet }, relayer] = await Promise.all([
    import('@zama-fhe/sdk'),
    import('@zama-fhe/sdk/ethers'),
    import('@zama-fhe/sdk/chains'),
    load(),
  ])
  await validateSession(s)
  const chain = { ...bscTestnet, network: s.rpc._getConnection().url }
  const sdk = new ZamaSDK(
    createConfig({
      chains: [chain],
      signer: s.signer,
      relayers: { 97: relayer },
      telemetry: false,
      storage: new MemoryStorage(),
      permitTTL: 1,
      runtime: { singleThread: true },
    }),
  )
  try {
    const wallet = await sdk.signer?.refreshWalletAccount?.()
    insist(
      wallet?.chainId === 97 && same(wallet.address, s.account),
      'Wallet changed. Reconnect before proceeding.',
    )
    const result = await action(sdk)
    await validateSession(s)
    return result
  } finally {
    sdk.terminate()
  }
}

export function encrypt(s: Session, load: LoadRelayer, vault: string, q: bigint, m: bigint) {
  return scoped(s, load, async (sdk) => {
    const { encryptedValues: handles, inputProof: proof } = await sdk.encrypt({
      values: [
        { type: 'euint16', value: q },
        { type: 'euint16', value: m },
      ],
      contractAddress: vault as Address,
      userAddress: s.account as Address,
    })
    insist(
      handles.length === 2 && handles.every((h) => /^0x[\da-f]{64}$/i.test(h)) && proof.length > 2,
      'Invalid encrypted output.',
    )
    return { vault, account: s.account, handles, proof }
  })
}

export function decrypt(s: Session, load: LoadRelayer, vault: string, raw: readonly string[]) {
  return scoped(s, load, async (sdk) => {
    const contractAddress = vault as Address
    const handles = raw as readonly Hex[]
    const unique = [...new Set(handles)].filter((h) => BigInt(h) !== 0n)
    insist(unique.length, 'Private receipt unavailable. Check the round and wallet.')
    await validateSession(s)
    await sdk.permits.grantPermit([contractAddress])
    await validateSession(s)
    const result = await sdk.decryption.decryptValues(
      unique.map((encryptedValue) => ({ contractAddress, encryptedValue })),
    )
    return handles.map((h) => {
      if (BigInt(h) === 0n) return 0n
      const v = result[h]
      insist(v !== undefined, 'Decryption incomplete. Retry after the relayer synchronizes.')
      return BigInt(v)
    })
  })
}

export function tierProof(s: Session, load: LoadRelayer, handle: Hex) {
  return scoped(s, load, async (sdk) => {
    const proof = await sdk.decryption.decryptPublicValues([handle])
    const price = Number(proof.clearValues[handle])
    insist(
      [0, 8, 10, 12].includes(price) && BigInt(proof.abiEncodedClearValues) === BigInt(price),
      'Invalid public result.',
    )
    return [price, proof.decryptionProof] as const
  })
}
