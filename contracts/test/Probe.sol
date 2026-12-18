// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {FHE, euint16, externalEuint16} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract Probe is ZamaBscConfig {
    euint16 public stored;

    constructor() {
        require(block.chainid == 31337);
    }

    function store(externalEuint16 handle, bytes calldata proof) external {
        stored = FHE.add(FHE.fromExternal(handle, proof), 0);
        FHE.allowThis(stored);
        FHE.allow(stored, msg.sender);
    }
}
