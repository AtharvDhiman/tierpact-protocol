// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {FHE} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC7984} from "@openzeppelin/confidential-contracts/token/ERC7984/ERC7984.sol";

/// @notice Valueless test token. The only mint is a fixed, publicly known allotment.
contract TierPactUSD is ERC7984, ZamaBscConfig {
    uint64 public constant ALLOTMENT = 1_000 * 1e6;
    uint256 public constant MAX_CLAIMS = 10_000;
    mapping(address => bool) public claimed;
    uint256 public claims;

    error TestOnly();
    error Unavailable();

    constructor() ERC7984("TierPact Test USD", "tpUSD", "") {
        if (block.chainid != 97 && block.chainid != 31337) revert TestOnly();
    }

    function claim() external {
        if (claimed[msg.sender] || claims >= MAX_CLAIMS) revert Unavailable();
        claimed[msg.sender] = true;
        ++claims;
        _mint(msg.sender, FHE.asEuint64(ALLOTMENT));
    }
}
