// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {RoundVault, TestPayment} from "./RoundVault.sol";

/// @notice Public registry. Only this deployment's token can be used by rounds in this registry.
contract RoundFactory is TestPayment {
    address[] public rounds;
    event RoundCreated(uint256 indexed id, address indexed vault, address indexed seller, uint64 deadline);

    constructor(address payment) TestPayment(payment) {}

    function count() external view returns (uint256) { return rounds.length; }

    function createRound(string calldata product, uint64 deadline) external returns (address vault) {
        vault = address(new RoundVault(address(token), msg.sender, product, deadline));
        emit RoundCreated(rounds.length, vault, msg.sender, deadline);
        rounds.push(vault);
    }
}
