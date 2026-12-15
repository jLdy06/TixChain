# TixChain — Blockchain Event Ticketing

TixChain is a live event ticketing platform backed by a built-in Local Testnet EVM and Solidity smart contract (`TixChainTicket.sol`). Users browse events, pay with standard payment methods (Credit Card, QRIS, Bank Virtual Account), verify tickets on-chain, transfer tickets to another wallet, and check in at venue gates with anti-double-entry protection.

## Roles & Demo Accounts

Sign in on the **Sign In** page using email and password — the app routes you based on your role (new account registration creates Customer accounts only):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `customer@tixchain.io` | `Customer123!` |
| **Organizer** | `organizer@tixchain.io` | `Organizer123!` |
| **Gate Staff** | `staff@tixchain.io` | `Staff123!` |

## Core Features

- **Customer**: Browse & filter events, purchase tickets (`mintTicket` on-chain), view dynamic QR passes, verify ticket authenticity & transaction receipts on the Local Testnet, transfer tickets (`transferTicket`), inspect transaction history & the live Blockchain Ledger, and manage face verification enrollment.
- **Event Organizer**: Create and publish multi-tier events (`createEvent` on-chain), manage ticket tiers, monitor check-ins and sales revenue, and track blockchain transactions.
- **Gate Staff**: Verify ticket authenticity & ownership on-chain (`verifyTicket`) plus face enrollment match, then approve check-in (`markAsUsed`) which permanently blocks double-entry.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, ethers.js v6
- **Backend & Local Testnet**: Node.js, Express, custom JSON-RPC Local Testnet (`server/localTestnet.ts`) executing compiled Solidity bytecode (`contracts/TixChainTicket.sol`)

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Start the development server** (runs on `http://localhost:3000`):
   ```bash
   npm run dev
   ```
3. **Compile smart contract, typecheck, and build**:
   ```bash
   npm run compile:contracts
   npm run lint
   npm run build
   ```

## Project Structure

```text
├── contracts/TixChainTicket.sol         # Solidity ticketing & anti-double-entry contract
├── scripts/compile-contract.mjs         # Compiles TixChainTicket.sol into src/contracts/
├── server/localTestnet.ts               # Built-in EVM Local Testnet RPC + ledger API
├── server.ts                            # Express + Vite server (port 3000)
└── src/
    ├── App.tsx                          # Application shell and view routing
    ├── index.css                        # Tailwind CSS v4 theme & base rules
    ├── types/tixchain.ts                # TypeScript domain types
    ├── data/mockData.ts                 # Demo accounts, events, and seed state
    ├── contracts/TixChainTicket.ts      # Compiled ABI and bytecode
    ├── services/blockchainTracker.ts    # Ethers v6 Local Testnet contract client
    ├── context/TixChainContext.tsx      # App state, role auth, and on-chain workflows
    └── components/
        ├── AuthView.tsx                 # Sign In & Registration
        ├── CheckoutView.tsx             # Checkout & on-chain ticket minting
        ├── CustomerProfileView.tsx      # Customer profile & face biometric enrollment
        ├── EventDetailsView.tsx         # Event info & tier quantity selection
        ├── ExploreEventsView.tsx        # Event discovery, search & category filters
        ├── GateStaffView.tsx            # Gate check-in scanner & double-entry block
        ├── Layout.tsx                   # Navbar, Footer, and ToastStack
        ├── MyTicketsView.tsx            # Passes, QR codes, verification & transfers
        ├── OrganizerPortalView.tsx      # Event creation, tiers & organizer dashboard
        ├── TicketMedia.tsx              # DynamicQRCode & EventArtwork helpers
        └── TransactionsView.tsx         # User transaction history & Local Blockchain Ledger
```

## License

Apache-2.0
