import { Contract, VoidSigner, formatEther, keccak256, type JsonRpcProvider } from 'ethers'
import { bscTestnet } from '@zama-fhe/sdk/chains'
import { ERC7984_INTERFACE_ID } from '@zama-fhe/sdk'
import { readConfidentialTokenAddressContract } from '@zama-fhe/sdk/ethers'
import { encrypt } from '../packages/sdk/crypto'
import { loadNode } from '../packages/sdk/node'
import { latest, same, explainError } from '../packages/sdk/safety'
import { addresses, deployment } from './bsc-common'

const underlying = '0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc'
const wrapper = '0xbD875FBC6048461f703691793049Da082CeF9e78'
const registry = '0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43'
const metadata = ['function symbol() view returns(string)', 'function decimals() view returns(uint8)']

async function inspectCandidate(rpc: JsonRpcProvider, from: string) {
  const token = new Contract(underlying, [...metadata, 'function mint(address,uint256)'], rpc)
  const confidential = new Contract(
    wrapper,
    [
      ...metadata,
      'function rate() view returns(uint256)',
      'function supportsInterface(bytes4) view returns(bool)',
      'function confidentialProtocolId() view returns(uint256)',
      'function underlying() view returns(address)',
      'function paused() view returns(bool)',
      'function observerCount() view returns(uint256)',
    ],
    rpc,
  )
  const [
    pair,
    asset,
    rate,
    symbol,
    decimals,
    protocolId,
    erc7984,
    underlyingSymbol,
    underlyingDecimals,
    paused,
    observerCount,
    mint,
  ] = await Promise.all([
    readConfidentialTokenAddressContract(rpc, registry, underlying),
    confidential.underlying(),
    confidential.rate(),
    confidential.symbol(),
    confidential.decimals(),
    confidential.confidentialProtocolId(),
    confidential.supportsInterface(ERC7984_INTERFACE_ID),
    token.symbol(),
    token.decimals(),
    confidential.paused(),
    confidential.observerCount(),
    token.mint.staticCall(from, 1_000_000_000n, { from }).then(
      () => true,
      () => false,
    ),
  ])
  const associated =
    Array.isArray(pair) && pair[0] === true && same(pair[1], wrapper) && same(asset, underlying)
  return {
    associated,
    symbol,
    decimals: Number(decimals),
    rate: String(rate),
    protocolId: Number(protocolId),
    erc7984,
    underlyingSymbol,
    underlyingDecimals: Number(underlyingDecimals),
    paused,
    observerCount: Number(observerCount),
    simulatedMintDidNotRevert: mint,
    caveat:
      'Read-only simulation cannot confirm the resulting balance or faucet limits. The wrapper has administrative observer and upgrade controls.',
  }
}
export async function preflight(rpc: JsonRpcProvider, cap: bigint, probe: boolean) {
  const head = await latest(rpc)
  const accounts = addresses()
  const from = accounts?.seller ?? registry
  const disposable = new VoidSigner(from, rpc)
  const assets = {
    registry,
    underlying,
    wrapper,
    acl: bscTestnet.aclContractAddress,
    kms: bscTestnet.kmsContractAddress,
    inputVerifier: bscTestnet.inputVerifierContractAddress,
  }
  const [codes, gasPrice, gas, balances, candidate] = await Promise.all([
    Promise.all(
      Object.entries(assets).map(async ([name, address]) => {
        const code = await rpc.getCode(address)
        return [name, { address, codeHash: code === '0x' ? null : keccak256(code) }]
      }),
    ),
    rpc.send('eth_gasPrice', []).then(BigInt),
    deployment('TierPactUSD')
      .then((tx) => rpc.estimateGas({ ...tx, from }))
      .catch(() => null),
    accounts
      ? Promise.all(
          Object.entries(accounts).map(async ([role, address]) => ({
            role,
            address,
            tBNB: formatEther(await rpc.getBalance(address)),
          })),
        )
      : null,
    inspectCandidate(rpc, from).catch(() => null),
  ])
  const gasBudget = gas ? ((gas * 12n) / 10n) * gasPrice : null
  const start = Date.now()
  // This synthetic input proof is discarded. The address supplies a domain only.
  // No wallet authorization, transaction, user order or relayer key is required.
  const encryption = probe
    ? await encrypt(
        { rpc, signer: disposable, account: disposable.address },
        loadNode,
        wrapper,
        1n,
        12n,
      ).then(
        ({ handles, proof }) => ({
          success: true,
          handles: handles.length,
          proofBytes: (proof.length - 2) / 2,
          ms: Date.now() - start,
        }),
        (e) => ({ success: false, reason: explainError(e) }),
      )
    : null
  const blockers: string[] = []
  if (!balances) blockers.push('No project test keystores')
  else if (balances.some((b) => b.tBNB === '0.0')) blockers.push('Free test gas needed')
  if (!gasBudget || gasBudget > cap) blockers.push('Deployment estimate unavailable or over cap')
  if (codes.some((row) => !(row[1] as { codeHash: string | null }).codeHash))
    blockers.push('Missing contract code')
  if (probe && !encryption?.success) blockers.push('Relayer input proof unavailable')
  return {
    checkedAt: new Date().toISOString(),
    chainId: 97,
    ...head,
    rpc: rpc._getConnection().url,
    limit: '10,000 requests per 5 minutes per published BSC policy',
    mode: 'read only',
    writes: 0,
    assetPolicy:
      'TierPact Test USD (tpUSD), unverified external faucet and administrative wrapper privileges',
    deploymentGas: gas?.toString() ?? null,
    gasPriceWei: gasPrice.toString(),
    deploymentBudgetTBNB: gasBudget ? formatEther(gasBudget) : null,
    capPerTransactionTBNB: formatEther(cap),
    balances,
    codes: Object.fromEntries(codes),
    candidate,
    relayer: bscTestnet.relayerUrl,
    encryption,
    blockers,
  }
}
