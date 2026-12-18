// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {FHE, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {TierPactUSD} from "../TierPactUSD.sol";

/// @dev Local integration fixture. Simulate ERC-7984 responses between zero and the requested amount.
contract ShortToken is TierPactUSD {
    uint64 public limit = type(uint64).max;

    constructor() { require(block.chainid == 31337); }

    function setLimit(uint64 next) external { limit = next; }

    function _update(address from, address to, euint64 amount) internal override returns (euint64) {
        return super._update(from, to, FHE.min(amount, limit));
    }
}
