// Keep this import dynamic so tsx and the shared crypto module use the same
// ESM runtime singleton, including when Hardhat's project is CommonJS.
export async function loadNode() {
  const { node } = await import('@zama-fhe/sdk/node')
  return node({ timeout: 90000 })
}
