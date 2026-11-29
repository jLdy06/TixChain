# TixChain — Fair Ticketing & Face Pass Vault

TixChain is a fiat-first live event ticketing web application built with React, TypeScript, Vite, and Tailwind CSS. Consumers pay with standard fiat channels (Credit/Debit Card, QRIS Instant, Direct Debit / Bank VA) while smart anti-scalp ceilings, free fan-to-fan pass transfers, 48-hour refunds, and touchless Face Pass turnstile verification run seamlessly behind the scenes.

## Features

- **Event Discovery & Search (`Explore Events`)**: Filter verified events by keyword, city, category, Face Pass requirement, and sort by recommended, lowest price, or remaining availability. Includes an accessible **A+ Large Print** mode.
- **Interactive Venue Map & Ticket Selection (`Event Details`)**: Choose ticket tiers, toggle step-free ADA companion seating, click seating zones directly on an interactive SVG amphitheater map, and review upfront pricing with zero hidden fees.
- **Authenticated Fiat Checkout (`Checkout`)**: Requires user sign-in before purchasing. Supports saved cards, adding new cards, QRIS dynamic QR payments with live countdown, Bank Virtual Account / Direct Debit, multi-ticket companion assignment, and instant pass issuance.
- **Digital Pass Vault & Turnstile Entry (`My Tickets`)**:
  - Rotating dynamic QR codes and offline cryptographic stubs
  - Apple / Google Wallet pass saving and print-friendly paper pass layout
  - $0.00 fee friend transfers
  - **Anti-Scalp Capped Resale**: Enforces each event's configured resale markup cap (`+0%` to `+25%`) and blocks scalper listings above the smart ceiling
  - **100% Face-Value Refund**: Cancel eligible passes and return seat inventory automatically
  - Interactive 1-second Face Pass turnstile simulator
- **Customer Identity Hub (`Face Pass`)**: Manage local biometric enclave Face Pass scanning, read-only Web3 ownership signer verification, saved fiat payment cards, and session audit logs.
- **Organizer & Admin Portal (`Organizer Portal`)**:
  - Create and publish new multi-tier events with cover artwork, anti-scalp resale caps, organizer royalties, and Face Pass rules
  - Edit or mint new ticket tiers and adjust anti-scalp policies live
  - Monitor hardware gate scanner fleet telemetry, run self-tests, and cycle turnstile optics
  - Audit searchable fiat orders, export ledger CSVs, and queue T+1 merchant settlements

## Demo Accounts

Sign in on the **Sign In** page using email and password — the app automatically routes you based on your role:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `customer@tixchain.io` | `Customer123!` |
| **Organizer** | `organizer@tixchain.io` | `Organizer123!` |
| **Admin** | `admin@tixchain.io` | `Admin123!` |

You can also register a brand-new customer account from the **Create Account** tab.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4, Plus Jakarta Sans, JetBrains Mono, Material Symbols Outlined
- **State Persistence**: Client-side context synced to `localStorage` (`tixchain_app_state_v2`)

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables (optional)**:
   ```bash
   cp .env.example .env
   ```

3. **Start the development server** (runs on `http://localhost:3000`):
   ```bash
   npm run dev
   ```

4. **Typecheck and build for production**:
   ```bash
   npm run lint
   npm run build
   ```

## Project Structure

```text
├── index.html                  # App entry, fonts, favicon, and SEO meta tags
├── metadata.json               # Applet metadata
├── package.json                # Dependencies and npm scripts
├── vite.config.ts              # Vite + Tailwind v4 configuration & asset copy plugin
└── src/
    ├── App.tsx                 # Shell layout and route view switching
    ├── index.css               # Tailwind theme tokens, print rules, and animations
    ├── types/tixchain.ts       # Domain TypeScript interfaces
    ├── data/mockData.ts        # Initial events, passes, gates, orders, and demo accounts
    ├── context/TixChainContext.tsx # Persistent application state & business actions
    ├── assets/images/          # Bundled event photography and avatar assets
    └── components/
        ├── AuthView.tsx
        ├── CheckoutView.tsx
        ├── CustomerProfileView.tsx
        ├── DynamicQRCode.tsx
        ├── EventArtwork.tsx
        ├── EventDetailsView.tsx
        ├── ExploreEventsView.tsx
        ├── Footer.tsx
        ├── MyTicketsView.tsx
        ├── Navbar.tsx
        ├── OrganizerPortalView.tsx
        └── ToastStack.tsx
```

## License

Apache-2.0
