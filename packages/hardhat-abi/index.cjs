// Only Hardhat 2's stack trace formatter uses this v5 ABI surface.
// Delegate parsing, selectors and decoding to the project's pinned ethers v6.
const { AbiCoder, FunctionFragment, ParamType } = require('ethers')

module.exports = {
  FunctionFragment,
  ParamType,
  Interface: { getSighash: (fragment) => fragment.selector },
  defaultAbiCoder: AbiCoder.defaultAbiCoder(),
}
