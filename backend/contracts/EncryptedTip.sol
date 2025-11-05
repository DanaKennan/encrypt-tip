// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title Encrypted Tip - Privacy-preserving on-chain tipping using Zama FHEVM
/// @notice Stores tip amounts encrypted and maintains per-creator encrypted totals
contract EncryptedTip is ZamaEthereumConfig {
    /// @dev Encrypted cumulative tips per creator
    mapping(address => euint64) private _creatorTotals;

    /// @notice Submit an encrypted tip amount for a creator
    /// @param inputAmount The external encrypted tip amount (handle)
    /// @param inputProof The input proof returned by the Relayer SDK
    /// @param creator The creator address receiving the tip
    function submitTip(
        externalEuint64 inputAmount,
        bytes calldata inputProof,
        address creator
    ) external payable {
        euint64 encryptedAmount = FHE.fromExternal(inputAmount, inputProof);

        _creatorTotals[creator] = FHE.add(_creatorTotals[creator], encryptedAmount);

        // Grant access for future decryptions
        FHE.allowThis(_creatorTotals[creator]);
        FHE.allow(_creatorTotals[creator], creator);
        // Optionally allow sender as well (commented out, enable if desired)
        // FHE.allow(_creatorTotals[creator], msg.sender);

        // Forward the attached ETH to the creator
        if (msg.value > 0) {
            (bool success, ) = payable(creator).call{value: msg.value}("");
            require(success, "ETH transfer failed");
        }
    }

    /// @notice Get the encrypted cumulative tips for a creator
    /// @param creator The creator address
    /// @return Encrypted total tips (handle)
    function getCreatorTotal(address creator) external view returns (euint64) {
        return _creatorTotals[creator];
    }

    /// @dev Internal helper to validate creator address
    /// @param creator The address to validate
    modifier validCreator(address creator) {
        require(creator != address(0), "Invalid creator address");
        _;
    }
}


