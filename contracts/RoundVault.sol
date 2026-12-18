// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {FHE, ebool, euint16, euint64, externalEuint16} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {IERC7984} from "@openzeppelin/confidential-contracts/interfaces/IERC7984.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ITestPayment is IERC7984 {
    function confidentialProtocolId() external view returns (uint256);
}

/// @dev Compatibility checks supplement deployment-time code verification.
///      The official factory has one immutable vetted token, never a creator-supplied address.
abstract contract TestPayment {
    ITestPayment public immutable token;
    uint64 public constant SCALE = 1e6;
    error UnsupportedPayment();

    constructor(address payment) {
        ITestPayment asset = ITestPayment(payment);
        if (
            (block.chainid != 97 && block.chainid != 31337) ||
            payment.code.length == 0 ||
            !asset.supportsInterface(type(IERC7984).interfaceId) ||
            asset.decimals() != 6 ||
            asset.confidentialProtocolId() != (block.chainid == 97 ? 10001 : type(uint256).max)
        ) revert UnsupportedPayment();
        token = asset;
    }
}

/// @notice An isolated, non-upgradeable sale of non-transferable demonstration vouchers.
contract RoundVault is TestPayment, ZamaBscConfig, ReentrancyGuard {
    enum Stage { Open, Allocating, Ready, Recovery }

    struct Receipt {
        euint16 quantity;
        euint16 ceiling;
        euint64 deposited;
        ebool funded;
        euint16 allocated;
        euint64 charge;
        euint64 refund;
        euint64 remainingRefund;
        euint16 credits;
    }

    struct Redemption {
        ebool success;
        bool checkedIn;
    }

    uint256 public constant CAPACITY = 8;
    address public immutable seller;
    string public product;
    uint64 public immutable deadline;
    uint64 public immutable recoveryAt;
    Stage public stage;
    uint256 public cursor;
    uint256 public refundCursor;
    address[] public buyers;
    mapping(address => bool) public joined;
    mapping(address => uint256) public attempts;
    mapping(address => mapping(uint256 => Redemption)) public redemptions;

    mapping(address => Receipt) private _orders;
    mapping(address => euint64) private _recoveryClaims;
    euint16[3] private _demand;
    euint16 private _price;
    euint64 private _provisional;
    euint64 public sellerDue;
    euint64 public sellerRemaining;
    euint16 public tierHandle;
    bool public verified;
    uint16 public tier;

    event OrderRecorded(address indexed buyer, uint256 indexed slot);
    event PriceFrozen();
    event Allocated(uint256 indexed slot);
    event Ready();
    event Recovery();
    event RefundSent(address indexed buyer);
    event ProceedsSent();
    event Redeemed(address indexed buyer, uint256 indexed attempt);
    event CheckedIn(address indexed buyer, uint256 indexed attempt);
    event TierVerified(uint16 price);

    error InvalidTerms();
    error WrongStage();
    error Ineligible();
    error MissingProof();
    error InvalidAttempt();

    constructor(address payment, address merchant, string memory description, uint64 closesAt) TestPayment(payment) {
        if (
            merchant == address(0) || bytes(description).length == 0 || bytes(description).length > 120 ||
            closesAt <= block.timestamp || closesAt > block.timestamp + 30 days
        ) revert InvalidTerms();
        seller = merchant;
        product = description;
        deadline = closesAt;
        recoveryAt = closesAt + 1 days;
    }

    function slotCount() external view returns (uint256) { return buyers.length; }

    /// @notice Uninitialized fields use the zero handle. Recovery invalidates provisional allocations.
    function receipt(address buyer) external view returns (Receipt memory r) {
        Receipt storage row = _orders[buyer];
        if (stage == Stage.Ready) return row;
        r.quantity = row.quantity;
        r.ceiling = row.ceiling;
        r.deposited = row.deposited;
        r.funded = row.funded;
        if (stage == Stage.Recovery) {
            r.refund = row.deposited;
            r.remainingRefund = _recoveryClaims[buyer];
        }
    }

    /// @notice A recorded slot can have zero economic effect. Decrypt funded and deposited to confirm.
    function submitOrder(externalEuint16 quantity, externalEuint16 ceiling, bytes calldata proof) external nonReentrant {
        if (stage != Stage.Open || block.timestamp >= deadline) revert WrongStage();
        if (msg.sender == seller || joined[msg.sender] || buyers.length >= CAPACITY) revert Ineligible();
        // Empty input proofs use a different FHE handle reuse path. Only fresh, bound inputs are accepted.
        if (proof.length == 0) revert MissingProof();
        euint16 q = FHE.fromExternal(quantity, proof);
        euint16 m = FHE.fromExternal(ceiling, proof);
        ebool inRange = FHE.and(FHE.ge(q, 1), FHE.le(q, 100));
        ebool cap = FHE.or(FHE.eq(m, 8), FHE.or(FHE.eq(m, 10), FHE.eq(m, 12)));
        ebool valid = FHE.and(inRange, cap);
        euint16 zero = FHE.asEuint16(0);
        euint16 units = FHE.select(valid, q, zero);
        euint16 limit = FHE.select(valid, m, zero);

        // Both operands sanitized before multiplication. At most 1,200 whole units per slot.
        euint64 request = FHE.mul(FHE.asEuint64(FHE.mul(units, limit)), SCALE);
        FHE.allowTransient(request, address(token));
        euint64 paid = token.confidentialTransferFrom(msg.sender, address(this), request);
        ebool full = FHE.and(valid, FHE.eq(paid, request));

        Receipt storage row = _orders[msg.sender];
        row.quantity = FHE.allowThis(q);
        row.ceiling = FHE.allowThis(m);
        row.deposited = FHE.allowThis(paid);
        row.funded = FHE.allowThis(full);
        _recoveryClaims[msg.sender] = paid;
        FHE.allow(q, msg.sender);
        FHE.allow(m, msg.sender);
        FHE.allow(paid, msg.sender);
        FHE.allow(full, msg.sender);

        euint16 backed = FHE.select(full, units, zero);
        _demand[0] = FHE.allowThis(FHE.add(_demand[0], backed));
        _demand[1] = FHE.allowThis(FHE.add(_demand[1], FHE.select(FHE.ge(limit, 10), backed, zero)));
        _demand[2] = FHE.allowThis(FHE.add(_demand[2], FHE.select(FHE.eq(limit, 12), backed, zero)));

        joined[msg.sender] = true;
        emit OrderRecorded(msg.sender, buyers.length);
        buyers.push(msg.sender);
    }

    /// @notice Anyone can make progress. Each allocation processes exactly the next immutable slot.
    function advance() external nonReentrant {
        if (block.timestamp < deadline || stage == Stage.Ready || stage == Stage.Recovery) revert WrongStage();
        if (block.timestamp >= recoveryAt) {
            stage = Stage.Recovery;
            emit Recovery();
        } else if (stage == Stage.Open) {
            _price = FHE.allowThis(FHE.select(
                FHE.ge(_demand[0], 100), FHE.asEuint16(8),
                FHE.select(FHE.ge(_demand[1], 60), FHE.asEuint16(10),
                    FHE.select(FHE.ge(_demand[2], 1), FHE.asEuint16(12), FHE.asEuint16(0)))
            ));
            stage = Stage.Allocating;
            emit PriceFrozen();
            if (buyers.length == 0) _finish();
        } else {
            Receipt storage row = _orders[buyers[cursor]];
            ebool accepts = FHE.and(FHE.gt(_price, 0), FHE.ge(row.ceiling, _price));
            euint16 fill = FHE.select(FHE.and(row.funded, accepts), row.quantity, FHE.asEuint16(0));
            euint64 cost = FHE.mul(FHE.asEuint64(FHE.mul(fill, _price)), SCALE);
            row.allocated = FHE.allowThis(fill);
            row.credits = fill;
            row.charge = FHE.allowThis(cost);
            row.refund = FHE.allowThis(FHE.sub(row.deposited, cost));
            row.remainingRefund = row.refund;
            // Always add, even for slot zero. Never grant a buyer access to the running sum.
            _provisional = FHE.allowThis(FHE.add(_provisional, cost));
            emit Allocated(cursor++);
            if (cursor == buyers.length) _finish();
        }
    }

    function _finish() private {
        stage = Stage.Ready;
        // Delay disclosure until every allocation is final. At most 8 x 3 bounded ACL grants.
        for (uint256 i; i < buyers.length; ++i) {
            address buyer = buyers[i];
            Receipt storage row = _orders[buyer];
            FHE.allow(row.allocated, buyer);
            FHE.allow(row.charge, buyer);
            FHE.allow(row.refund, buyer);
        }
        sellerDue = FHE.allowThis(FHE.add(_provisional, 0));
        sellerRemaining = sellerDue;
        FHE.allow(sellerDue, seller);
        // Bind a dedicated output to this vault even for two empty rounds closed in the same block.
        ebool domain = FHE.eq(FHE.asEaddress(address(this)), address(this));
        tierHandle = FHE.allowThis(FHE.select(domain, _price, FHE.asEuint16(0)));
        FHE.makePubliclyDecryptable(tierHandle);
        emit Ready();
    }

    /// @notice Optional public proof, independent of all payments and redemptions.
    function publishTier(uint16 price, bytes calldata proof) external nonReentrant {
        if (stage != Stage.Ready || verified) revert WrongStage();
        bytes32[] memory handles = new bytes32[](1);
        handles[0] = euint16.unwrap(tierHandle);
        FHE.checkSignatures(handles, abi.encode(price), proof);
        verified = true;
        tier = price;
        emit TierVerified(price);
    }

    function withdrawRefund() external nonReentrant {
        if (!joined[msg.sender]) revert Ineligible();
        _refund(msg.sender);
    }

    /// @notice One optional sweep through the slots. Independent pull retries remain available.
    function distributeNextRefund() external nonReentrant {
        if (refundCursor >= buyers.length) revert WrongStage();
        _refund(buyers[refundCursor++]);
    }

    function _refund(address buyer) private {
        if (stage == Stage.Recovery) {
            _recoveryClaims[buyer] = _pay(buyer, _recoveryClaims[buyer]);
        } else if (stage == Stage.Ready) {
            Receipt storage row = _orders[buyer];
            row.remainingRefund = _pay(buyer, row.remainingRefund);
        } else {
            revert WrongStage();
        }
        emit RefundSent(buyer);
    }

    function withdrawProceeds() external nonReentrant {
        if (stage != Stage.Ready) revert WrongStage();
        if (msg.sender != seller) revert Ineligible();
        sellerRemaining = _pay(seller, sellerRemaining);
        emit ProceedsSent();
    }

    function _pay(address beneficiary, euint64 due) private returns (euint64 remaining) {
        FHE.allowTransient(due, address(token));
        euint64 sent = token.confidentialTransfer(beneficiary, due);
        remaining = FHE.allowThis(FHE.sub(due, sent));
        FHE.allow(remaining, beneficiary);
    }

    function redeemOne() external nonReentrant {
        if (stage != Stage.Ready) revert WrongStage();
        if (!joined[msg.sender]) revert Ineligible();
        Receipt storage row = _orders[msg.sender];
        ebool success = FHE.allowThis(FHE.ge(row.credits, 1));
        row.credits = FHE.allowThis(FHE.sub(row.credits, FHE.asEuint16(success)));
        FHE.allow(row.credits, msg.sender);
        FHE.allow(success, msg.sender);
        FHE.allow(success, seller);
        uint256 attempt = ++attempts[msg.sender];
        redemptions[msg.sender][attempt].success = success;
        emit Redeemed(msg.sender, attempt);
    }

    /// @notice Idempotent public check-in marker for an attempt of either outcome.
    ///         A merchant must also privately verify success before performing the demo job.
    function fulfill(address buyer, uint256 attempt) external nonReentrant {
        if (msg.sender != seller) revert Ineligible();
        if (attempt == 0 || attempt > attempts[buyer]) revert InvalidAttempt();
        Redemption storage redemption = redemptions[buyer][attempt];
        if (redemption.checkedIn) return;
        redemption.checkedIn = true;
        emit CheckedIn(buyer, attempt);
    }
}
