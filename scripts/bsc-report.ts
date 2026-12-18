// Read-only. Derive fees, actions and constructor arguments from public data.
import { existsSync } from 'node:fs'
import {
  Contract,
  formatEther,
  Interface,
  isHexString,
  parseEther,
  ZeroAddress,
  type JsonRpcProvider,
} from 'ethers'
import { bscTestnet } from '@zama-fhe/sdk/chains'
import { TierPactUSD, RoundVault } from '../packages/sdk/abi'
import { factoryInterface, type Campaign, type Round } from '../packages/sdk/evidence'
import { explainError, explorer, insist, latest, openRpc, same } from '../packages/sdk/safety'
import { deployment, journalPath, manifest, read, save, type Journal } from './bsc-common'
import { verify } from './bsc-verify'

const output = 'evidence/bsc-receipts.json'
const tokenAbi = new Interface(TierPactUSD)
const vaultAbi = new Interface(RoundVault)

function publicHashes(): string[] {
  // The project journal contains only public identifiers. A clean checkout
  // instead reads the published hash list, never a wallet or passphrase.
  const hashes: string[] = existsSync(journalPath)
    ? Object.values((read(journalPath) as Journal).sent)
    : read(output).receipts.map((row: { hash: string }) => row.hash)
  insist(
    hashes.length > 0 && hashes.length <= 150 && hashes.every((h) => isHexString(h, 32)),
    'Invalid receipt set.',
  )
  insist(new Set(hashes).size === hashes.length, 'Duplicate receipt.')
  return hashes
}

// Check the persistent on-chain permissions of the current output handles.
// This does not request any decryption or enumerate arbitrary outside accounts.
async function checkPermissions(rpc: JsonRpcProvider, r: Round) {
  const { block, timestamp } = await latest(rpc)
  const tag = { blockTag: block }
  const acl = new Contract(
    bscTestnet.aclContractAddress,
    [
      'function persistAllowed(bytes32,address) view returns(bool)',
      'function isAllowedForDecryption(bytes32) view returns(bool)',
    ],
    rpc,
  )
  const vault = new Contract(r.address, vaultAbi, rpc)
  const roles = [r.address, r.seller, ...r.buyers, ZeroAddress]
  let checks = 0
  async function check(handle: string, readers: string[], isPublic = false) {
    insist(BigInt(handle) !== 0n, 'Expected initialized output.')
    const [published, access] = await Promise.all([
      acl.isAllowedForDecryption(handle, tag),
      Promise.all(roles.map((role) => acl.persistAllowed(handle, role, tag))),
    ])
    insist(published === isPublic, 'Unexpected public decryption permission.')
    for (const [i, role] of roles.entries())
      insist(access[i] === (i === 0 || readers.includes(role)), 'Unexpected persistent output permission.')
    checks += roles.length + 1
  }
  for (const buyer of r.buyers) {
    const receipt = await vault.receipt(buyer, tag)
    insist(receipt.length === 9, 'Unexpected receipt fields.')
    for (const handle of receipt) await check(handle, [buyer])
  }
  await check(await vault.sellerDue(tag), [r.seller])
  await check(await vault.sellerRemaining(tag), [r.seller])
  await check((await vault.redemptions(r.buyers[0], 1, tag)).success, [r.buyers[0], r.seller])
  await check(await vault.tierHandle(tag), [], true)
  return {
    round: r.id,
    block,
    timestamp,
    checks,
    acl: bscTestnet.aclContractAddress,
    scope:
      'Current buyer receipts, seller totals, first redemption and final tier. Checked vault, seller, buyers, zero address and public decryption flags.',
  }
}

async function report(rpc: JsonRpcProvider) {
  const m = manifest()
  const { rounds } = await verify(rpc, m)
  const hashes = publicHashes()
  const seller = rounds[0].seller
  const buyers = rounds[0].buyers
  const participant = (address: string) => buyers.some((a) => same(a, address))
  const deployed = [m.token, m.factory, ...m.rounds]
  const required = [...deployed.map((d) => d.hash), ...m.rounds.flatMap((d) => d.txs)]
  insist(
    required.every((hash) => hashes.includes(hash)),
    'Deployment or settlement receipt missing.',
  )
  const creations = await Promise.all([
    deployment('TierPactUSD'),
    deployment('RoundFactory', m.token.address),
  ])
  function vaultConstructor(r: Campaign) {
    return vaultAbi.encodeDeploy([m.token.address, r.seller, r.product, r.deadline])
  }
  const constructors = [
    { name: 'TierPactUSD', address: m.token.address, arguments: tokenAbi.encodeDeploy([]) },
    {
      name: 'RoundFactory',
      address: m.factory.address,
      arguments: factoryInterface.encodeDeploy([m.token.address]),
    },
    ...m.rounds.map((r) => ({ name: 'RoundVault', address: r.address, arguments: vaultConstructor(r) })),
  ]
  const receipts = []
  let total = 0n
  // Keep each JSON-RPC batch below the public endpoint limit.
  for (let i = 0; i < hashes.length; i += 5) {
    const rows = await Promise.all(
      hashes.slice(i, i + 5).map(async (hash) => {
        const [tx, receipt] = await Promise.all([rpc.getTransaction(hash), rpc.getTransactionReceipt(hash)])
        insist(tx && receipt?.status === 1 && tx.chainId === 97n, 'Missing or failed transaction.')
        const b = await rpc.getBlock(receipt.blockNumber)
        insist(b && b.hash === receipt.blockHash && tx.blockHash === b.hash, 'Noncanonical receipt.')
        insist(same(tx.from, seller) || participant(tx.from), 'Unexpected test signer.')
        let action: string
        if (tx.to === null) {
          const index = creations.findIndex((c) => c.data === tx.data)
          insist(
            index >= 0 && hash === deployed[index].hash && same(tx.from, seller),
            'Deployment input mismatch.',
          )
          action = 'deploy ' + constructors[index].name
        } else if (same(tx.to, m.factory.address)) {
          const r = m.rounds.find((r) => r.hash === hash)
          insist(
            r &&
              same(tx.from, seller) &&
              tx.data === factoryInterface.encodeFunctionData('createRound', [r.product, r.deadline]),
            'Factory calldata mismatch.',
          )
          action = 'createRound'
        } else if (same(tx.to, m.token.address)) {
          const call = tokenAbi.parseTransaction(tx)
          insist(
            call && participant(tx.from) && ['claim', 'setOperator'].includes(call.name),
            'Unexpected token call.',
          )
          if (call.name === 'setOperator')
            insist(
              m.rounds.some((r) => same(r.address, call.args[0])),
              'Unexpected operator.',
            )
          action = call.name
        } else if (participant(tx.to) && same(tx.from, seller) && tx.data === '0x') {
          insist(tx.value > 0n && tx.value <= parseEther('0.005'), 'Unexpected synthetic gas allocation.')
          action = 'fund buyer'
        } else {
          const call = vaultAbi.parseTransaction(tx)
          insist(
            call && m.rounds.some((r) => r.txs.includes(hash) && r.address === tx.to),
            'Unrecognized vault transaction.',
          )
          action = call.name
        }
        insist(action === 'fund buyer' || tx.value === 0n, 'Unexpected native token value.')
        total += receipt.fee
        return {
          action,
          hash,
          url: explorer + '/tx/' + hash,
          block: b.number,
          timestamp: b.timestamp,
          from: tx.from,
          to: tx.to ?? receipt.contractAddress,
          gas: receipt.gasUsed.toString(),
          feeTBNB: formatEther(receipt.fee),
        }
      }),
    )
    receipts.push(...rows)
  }
  receipts.sort((a, b) => a.block - b.block)
  const permissions = []
  for (const r of rounds) permissions.push(await checkPermissions(rpc, r))
  return {
    chainId: 97,
    scope:
      'Successful project transactions only. Gas allocations between project accounts are excluded from fees. No faucet or private receipt data.',
    checkedAt: new Date().toISOString(),
    confirmed: receipts.length,
    feesTBNB: formatEther(total),
    constructors,
    permissions,
    receipts,
  }
}

async function main() {
  const rpc = await openRpc(process.env.TP_RPC)
  try {
    const result = await report(rpc)
    save(output, result)
    console.log(result.confirmed, 'confirmed project transactions,', result.feesTBNB, 'tBNB in fees.')
  } finally {
    rpc.destroy()
  }
}
main().catch((e) => {
  console.error('BSC report stopped.', explainError(e))
  process.exitCode = 1
})
