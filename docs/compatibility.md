# Integration record

Windows x64, Node 22.19.0 and npm 11.6.2 were used locally. The lockfile fixes transitive packages. The Linux workflow installs Chromium and uses the same commands.

| Component | Tested configuration |
| --- | --- |
| Compiler | Local solc-js 0.8.30, Cancun, viaIR, optimizer enabled, 200 runs |
| Hardhat | 2.29.2 with hardhat-ethers 3.1.4, @fhevm/hardhat-plugin and host-contracts-cleartext 0.13.0-1 |
| Cryptography | @fhevm/solidity 0.14.9 and encrypted-types 0.0.4, @fhevm/sdk 0.13.9 and @zama-fhe/sdk 3.9.2 |
| Payment | OpenZeppelin confidential-contracts 0.5.3, contracts and contracts-upgradeable 5.6.1 |
| Client | ethers 6.18.0, viem 2.58.14, Vite 7.3.8, React and React DOM 19.3.1, React Router DOM 7.18.8, TypeScript 5.9.3 |
| Browser tests | Playwright 1.58.2, Chromium |

The published confidential-contracts peer pin targets @fhevm/solidity 0.11.1. The package override uses 0.14.9 for the official ZamaBscConfig missing from 0.13.4. This is a deliberate compatibility deviation with prerelease tooling. The probe tests real OpenZeppelin transfer semantics and a permitted handle across transactions. The complete vault compiles and runs on the Hardhat cleartext host. The same build deployed to BSC Testnet with confidential protocol ID 10001. No dependencies have been patched on disk.

- Local 31337 expects the maximum uint256 protocol ID. Public scripts require chain 97 and protocol ID 10001. Constructors reject other chains including 56. The SDK and Solidity addresses agree for ACL and KMS.
- The browser loads the SDK lazily. The browser check compiles the pinned TFHE WASM binary and waits for the encryption worker's startup handshake. Worker and WASM are served on the same origin. Separate [browser](../evidence/browser-proof.json) and [Node](../evidence/bsc-preflight.json) checks each produced a real Zama input proof for two synthetic values on the chain 97 preset. Neither submitted a transaction. A separate live run used the Node SDK with authorized test accounts to submit encrypted orders and read private escrow receipts. [Round 2](../evidence/metamask-round-2.md) exercised Chrome and MetaMask on a local production build with live chain 97 settlement.
- See [compiler output](../evidence/compiler.json) for runtime sizes and standard input hashes. `npm run compile` writes Solidity standard JSON to `.local/verification/` and regenerates the ABI and runtime references. Recompile with the recorded compiler, compare the deployed runtime after blanking only the compiler-listed immutable ranges, then validate those immutables against the creation transaction and getters. The SDK also compares exact code hashes in a verified manifest. The [four BscScan code tabs](network.md#verified-contracts-on-bscscan) show an exact match for the original Solidity Standard JSON inputs compiled with `v0.8.30+commit.73712a01`.
- The actual registry matched cUSDCMock and USDCMock, both with six decimals, rate 1, ERC-7984 support and protocol 10001. The simulated mint did not revert. Faucet limits, effective balances and token source were not independently established. An upgradeable asset with administrative observer permissions would introduce additional disclosure assumptions. The non-upgradeable TierPact Test USD fallback issues 1,000 tpUSD once per address up to 10,000 claims and cannot be used on mainnet. See the deployed [tpUSD test token](https://testnet.bscscan.com/address/0x81F5c8Eb4A2cdE26047d54A465bf86fAD5eB32a7).

## Reproducing the deployment

Hardhat compiled the original deployment in separate jobs. A clean build can group more source files into one standard JSON input. That changes the input digest and compiler-assigned source IDs. On 19 December, the clean build matched the original ABI, creation bytecode and runtime bytecode for all three contracts. The [BscScan record](../evidence/bsc-source.json) identifies the input hashes used for explorer verification. The release archive `tierpact-solc.zip` retains those inputs.

## Dependency maintenance

On 19 December 2026 a clean `npm ci` reported zero known vulnerabilities, down from 23. Run `npm ls --all` and `npm run check` to verify the dependency tree and application. Advisory counts can change over time. TierPact remains a testnet prototype. The [browser proof](../evidence/browser-proof.json) uses synthetic inputs without a wallet or on-chain writes. The [MetaMask run](../evidence/metamask-round-2.md) predates this dependency update.

The FHEVM plugin uses Hardhat 2. We kept the Solidity compiler, contract libraries and Zama SDKs fixed. npm overrides pin the test runner and its glob dependencies, the compiler's temporary file helper and the older cookie dependency. The lockfile keeps Hardhat on ws 7.5.16 while ethers and viem use ws 8.23.1.

Two local development packages replace obsolete dependencies in the test tooling. [The ABI adapter](../packages/hardhat-abi/index.cjs) implements the subset of the ethers v5 ABI interface used by Hardhat's error formatter with ethers v6. This removes the old signing-key dependency tree. [The event adapter](../packages/hardhat-event-equality/index.cjs) uses Node's strict deep equality for the Hardhat provider's event filters. Neither package is a general replacement for the original library. Both are private, local development dependencies and stay out of the web build. When changing Hardhat or its ethers plugin, recheck their API usage and run `npm run doctor` before the full tests.

## Browser build

The browser uses the BSC network relayer. The Vite build excludes the SDK's optional cleartext Forge backend, including its public test signer fixtures. The in-memory rehearsal runs separately in Hardhat. Run `node scripts/browser-proof.mjs` after compilation to test a real encrypted input without a wallet or transaction.
