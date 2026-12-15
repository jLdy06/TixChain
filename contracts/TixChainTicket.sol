// SPDX-License-Identifier: MIT
pragma solidity >=0.8.20 <0.10.0;

/**
 * @title TixChainTicket
 * @notice Event-ticketing smart contract enforcing:
 *         1. Every ticket is recorded on-chain and can be verified as Valid or Used.
 *         2. Valid tickets can be transferred to another wallet address on-chain.
 *         3. Once scanned at the gate, a ticket becomes Used forever (no double entry).
 */
contract TixChainTicket {
    enum TicketStatus {
        Valid,
        Used
    }

    struct EventRecord {
        bool exists;
        address organizer;
    }

    struct TicketRecord {
        bool exists;
        string eventId;
        address owner;
        string ticketType;
        uint256 faceValueCents;
        TicketStatus status;
        uint256 transferCount;
    }

    address public immutable platformAdmin;
    uint256 public totalEvents;
    uint256 public totalMinted;

    mapping(bytes32 => EventRecord) private eventsMap;
    mapping(bytes32 => TicketRecord) private tickets;

    error EventAlreadyExists(string eventId);
    error EventNotFound(string eventId);
    error TicketAlreadyExists(string ticketId);
    error TicketNotFound(string ticketId);
    error TicketAlreadyUsed(string ticketId);
    error InvalidRecipient();

    event EventCreated(
        bytes32 indexed eventKey,
        string eventId,
        address indexed organizer
    );

    event TicketMinted(
        bytes32 indexed ticketKey,
        string ticketId,
        string eventId,
        address indexed owner,
        string ticketType,
        uint256 faceValueCents
    );

    event TicketTransferred(
        bytes32 indexed ticketKey,
        string ticketId,
        address indexed from,
        address indexed to
    );

    event TicketUsed(
        bytes32 indexed ticketKey,
        string ticketId,
        string eventId,
        address indexed verifiedBy
    );

    constructor() {
        platformAdmin = msg.sender;
    }

    function getKey(string memory value) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(value));
    }

    // Rule 1: Organizer creates an event on-chain
    function createEvent(string calldata eventId) external returns (bytes32) {
        bytes32 eventKey = getKey(eventId);
        if (eventsMap[eventKey].exists) {
            revert EventAlreadyExists(eventId);
        }

        eventsMap[eventKey] = EventRecord({
            exists: true,
            organizer: msg.sender
        });
        totalEvents += 1;

        emit EventCreated(eventKey, eventId, msg.sender);
        return eventKey;
    }

    // Rule 2: Issue a new Valid ticket after payment is confirmed
    function mintTicket(
        string calldata ticketId,
        string calldata eventId,
        string calldata ticketType,
        uint256 faceValueCents
    ) external returns (bytes32) {
        bytes32 eventKey = getKey(eventId);
        if (!eventsMap[eventKey].exists) {
            revert EventNotFound(eventId);
        }

        bytes32 ticketKey = getKey(ticketId);
        if (tickets[ticketKey].exists) {
            revert TicketAlreadyExists(ticketId);
        }

        tickets[ticketKey] = TicketRecord({
            exists: true,
            eventId: eventId,
            owner: msg.sender,
            ticketType: ticketType,
            faceValueCents: faceValueCents,
            status: TicketStatus.Valid,
            transferCount: 0
        });
        totalMinted += 1;

        emit TicketMinted(
            ticketKey,
            ticketId,
            eventId,
            msg.sender,
            ticketType,
            faceValueCents
        );
        return ticketKey;
    }

    // Rule 3: Transfer ticket ownership on-chain while Valid
    function transferTicket(
        string calldata ticketId,
        address to
    ) external {
        if (to == address(0)) revert InvalidRecipient();

        bytes32 ticketKey = getKey(ticketId);
        TicketRecord storage t = tickets[ticketKey];
        if (!t.exists) revert TicketNotFound(ticketId);
        if (t.status == TicketStatus.Used) revert TicketAlreadyUsed(ticketId);

        address previousOwner = t.owner;
        t.owner = to;
        t.transferCount += 1;

        emit TicketTransferred(ticketKey, ticketId, previousOwner, to);
    }

    // Rule 4: Gate staff marks ticket Used once (second scan automatically fails)
    function markAsUsed(string calldata ticketId) external {
        bytes32 ticketKey = getKey(ticketId);
        TicketRecord storage t = tickets[ticketKey];
        if (!t.exists) revert TicketNotFound(ticketId);
        if (t.status == TicketStatus.Used) revert TicketAlreadyUsed(ticketId);

        t.status = TicketStatus.Used;
        emit TicketUsed(ticketKey, ticketId, t.eventId, msg.sender);
    }

    // Anyone (Customer or Gate Staff) can check if a ticket is authentic and Valid/Used
    function verifyTicket(string calldata ticketId)
        external
        view
        returns (
            bool exists,
            string memory eventId,
            address owner,
            string memory ticketType,
            uint256 faceValueCents,
            uint8 status,
            uint256 transferCount
        )
    {
        TicketRecord storage t = tickets[getKey(ticketId)];
        return (
            t.exists,
            t.eventId,
            t.owner,
            t.ticketType,
            t.faceValueCents,
            uint8(t.status),
            t.transferCount
        );
    }
}
