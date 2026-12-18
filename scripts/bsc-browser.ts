// Isolated, no-wallet entry for the optional online check only. Never shipped in the SPA.
import { VoidSigner } from 'ethers'
import { loadWeb } from '../packages/sdk/browser'
import { encrypt } from '../packages/sdk/crypto'
import { explainError, latest, openRpc } from '../packages/sdk/safety'

async function probe() {
  const rpc = await openRpc()
  try {
    const { block } = await latest(rpc)
    const signer = new VoidSigner('0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43', rpc)
    const start = performance.now()
    const { handles, proof } = await encrypt(
      { rpc, signer, account: signer.address },
      loadWeb,
      '0xbD875FBC6048461f703691793049Da082CeF9e78',
      1n,
      12n,
    )
    return {
      success: true,
      chainId: 97,
      block,
      handles: handles.length,
      proofBytes: (proof.length - 2) / 2,
      ms: Math.round(performance.now() - start),
      writes: 0,
    }
  } finally {
    rpc.destroy()
  }
}
probe()
  .catch((e) => ({ success: false, reason: explainError(e), category: e?.name }))
  .then((result) => {
    document.body.dataset.result = JSON.stringify(result)
  })
