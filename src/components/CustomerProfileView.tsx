import React, { useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { PassItem } from '../types/tixchain';
import { DynamicQRCode } from './DynamicQRCode';

export const CustomerProfileView: React.FC = () => {
  const {
    user,
    passes,
    enrollFacePass,
    switchWalletSigner,
    addSavedCard,
    setRoute,
    signOutUser,
    pushToast,
  } = useTixChain();

  const [scanningFace, setScanningFace] = useState(false);
  const [showSimBox, setShowSimBox] = useState(false);
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [modalPass, setModalPass] = useState<PassItem | null>(null);

  const [newBrand, setNewBrand] = useState<'Visa' | 'Mastercard' | 'Amex'>(
    'Visa'
  );
  const [newLast4, setNewLast4] = useState('');
  const [newExpiry, setNewExpiry] = useState('11/29');

  const handleRescan = () => {
    setScanningFace(true);
    window.setTimeout(() => {
      setScanningFace(false);
      enrollFacePass();
    }, 950);
  };

  const handleCopyWallet = () => {
    navigator.clipboard?.writeText(user.walletAddress).catch(() => {});
    pushToast(
      'Wallet Address Copied',
      `${user.walletAddress.slice(0, 10)}...${user.walletAddress.slice(-6)} copied to clipboard.`,
      'info'
    );
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = newLast4.replace(/\D/g, '').slice(-4) || '7731';
    addSavedCard({
      brand: newBrand,
      last4: digits.padStart(4, '0'),
      expiry: newExpiry || '11/29',
    });
    setShowAddCardModal(false);
    setNewLast4('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 pt-8 pb-16 space-y-8">
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-[13px]">
        <div className="flex items-center gap-2 text-[#464555]">
          <span>Account Central</span>
          <span>·</span>
          <span className="font-bold text-[#3525cd]">
            Identity &amp; Face Pass Hub
          </span>
        </div>
        <div className="flex items-center gap-3 font-semibold text-[#006c49]">
          <span>Polygon Proof Node #14,892 Synced</span>
          <span className="text-[#c7c4d8]">|</span>
          <span>Zero-Knowledge Secured</span>
        </div>
      </div>

      {/* Profile Header Hero Card */}
      <section className="bg-[#ffffff] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#efeeec] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="relative shrink-0">
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-24 h-24 rounded-2xl object-cover shadow-md"
            />
            <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-[#006c49] text-white flex items-center justify-center shadow-sm">
              <span className="material-symbols-outlined text-[18px]">face</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[28px] font-extrabold text-[#1a1c1b]">
                {user.name}
              </h1>
              <span className="text-[12px] font-bold text-[#006c49]">
                Verified Passholder
              </span>
              <span className="text-[12px] font-mono text-[#464555] bg-[#f4f3f1] px-2.5 py-0.5 rounded-md">
                ID: {user.memberId}
              </span>
            </div>
            <p className="text-[14px] text-[#464555] flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>{user.email}</span>
              <span>·</span>
              <span>Member since {user.memberSince}</span>
              <span>·</span>
              <span>Tier 3 Trust Score ({user.trustScore}% Anti-Bot)</span>
              <span>·</span>
              <span className="text-[#006c49] font-semibold">
                Zero Gate Violations
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-stretch gap-3 w-full lg:w-auto">
          <div className="flex-1 lg:flex-initial px-5 py-3.5 bg-[#f4f3f1] rounded-2xl">
            <div className="text-[12px] text-[#464555]">Gate Status</div>
            <div className="text-[15px] font-bold text-[#006c49] flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-[18px]">bolt</span>
              {user.facePassEnrolled ? 'Express Ready' : 'Needs Scan'}
            </div>
          </div>
          <div className="flex-1 lg:flex-initial px-5 py-3.5 bg-[#f4f3f1] rounded-2xl">
            <div className="text-[12px] text-[#464555]">Linked Passes</div>
            <div className="text-[15px] font-bold text-[#1a1c1b] mt-0.5 tabular-nums">
              {passes.length} Active / 4 Past
            </div>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="px-5 py-3.5 rounded-2xl bg-[#ffdad6] hover:bg-[#ffc6be] text-[#93000a] font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
          >
            <span className="material-symbols-outlined text-[19px]">
              logout
            </span>
            <span>Log Out</span>
          </button>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 Cols): Biometric Face Pass + Read-Only Wallet */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Face Pass Biometrics */}
          <section className="bg-[#ffffff] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#efeeec] space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3525cd]">
                  Frictionless Gate Admission
                </span>
                <h2 className="text-[22px] font-bold text-[#1a1c1b]">
                  One-Time Face Pass Verification
                </h2>
              </div>
              <span className="text-[12px] font-bold text-[#006c49]">
                {user.facePassEnrolled
                  ? 'Enrolled & Active'
                  : 'Enrollment Pending'}
              </span>
            </div>

            {/* Golden-Ratio Biometric Alignment Scan Box */}
            <div className="relative w-full h-80 rounded-2xl overflow-hidden bg-[#1a1c1b] flex items-center justify-center">
              <img
                src={user.avatarUrl}
                alt={`${user.name} biometric alignment preview`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-90"
              />
              {scanningFace && (
                <div className="absolute inset-x-0 top-0 h-1 bg-[#6ffbbe] shadow-[0_0_16px_#6ffbbe] animate-scanline" />
              )}

              {/* Golden Ratio SVG Mesh Overlay */}
              <svg
                viewBox="0 0 400 320"
                className="absolute inset-0 w-full h-full pointer-events-none"
                fill="none"
              >
                <ellipse
                  cx="200"
                  cy="150"
                  rx="72"
                  ry="98"
                  stroke="#6ffbbe"
                  strokeOpacity="0.8"
                  strokeDasharray="4 3"
                  strokeWidth="1.75"
                />
                <line
                  x1="140"
                  y1="130"
                  x2="260"
                  y2="130"
                  stroke="#6ffbbe"
                  strokeOpacity="0.7"
                  strokeDasharray="2 2"
                  strokeWidth="1.2"
                />
                <line
                  x1="200"
                  y1="40"
                  x2="200"
                  y2="260"
                  stroke="#6ffbbe"
                  strokeOpacity="0.45"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <circle
                  cx="170"
                  cy="130"
                  r="10"
                  stroke="#6ffbbe"
                  strokeWidth="1.5"
                />
                <circle
                  cx="230"
                  cy="130"
                  r="10"
                  stroke="#6ffbbe"
                  strokeWidth="1.5"
                />
                <path
                  d="M60 70 L40 70 L40 90 M340 70 L360 70 L360 90 M40 240 L40 260 L60 260 M360 240 L360 260 L340 260"
                  stroke="#c3c0ff"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>

              <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-[#ffffff]/95 backdrop-blur-md px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#6cf8bb] text-[#005236] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[19px]">
                    check
                  </span>
                </div>
                <div>
                  <div className="text-[13px] font-bold text-[#1a1c1b]">
                    {scanningFace
                      ? 'Re-computing Enclave Mesh...'
                      : 'Biometric Mesh Verified'}
                  </div>
                  <div className="text-[11px] font-mono text-[#464555]">
                    {user.biometricHash.slice(0, 12)}...
                    {user.biometricHash.slice(-4)} (Local Enclave)
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#f4f3f1] p-4 rounded-2xl flex items-start gap-3.5">
              <span className="material-symbols-outlined text-[#3525cd] text-[22px] shrink-0 mt-0.5">
                enhanced_encryption
              </span>
              <div className="text-[13px] text-[#464555] leading-relaxed">
                <strong className="text-[#1a1c1b] block">
                  100% Encrypted &amp; Stored Off-Chain
                </strong>
                Raw photos are never uploaded or stored on any central server or
                blockchain. Only an irreversible SHA-256 geometric proof stays
                inside your device hardware enclave.
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleRescan}
                disabled={scanningFace}
                className="h-12 px-6 rounded-2xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[14px] flex items-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]">
                  refresh
                </span>
                <span>
                  {scanningFace ? 'Scanning...' : 'Update / Re-scan Face'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowSimBox((v) => !v)}
                className="h-12 px-6 rounded-2xl bg-[#efeeec] hover:bg-[#e3e2e0] text-[#3525cd] font-bold text-[14px] flex items-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]">
                  sensors
                </span>
                <span>Test Turnstile Simulator</span>
              </button>
            </div>

            {showSimBox && (
              <div className="p-5 bg-[#f4f3f1] rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[#1a1c1b]">
                    Venue Express Turnstile Simulation (Lane #4)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowSimBox(false)}
                    className="text-[12px] font-bold text-[#777587] hover:text-[#1a1c1b]"
                  >
                    Close
                  </button>
                </div>
                <div className="bg-[#ffffff] p-4 rounded-xl flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#6cf8bb] text-[#005236] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined material-symbols-filled text-[28px]">
                      check_circle
                    </span>
                  </div>
                  <div>
                    <div className="text-[14px] font-bold text-[#006c49]">
                      TURNSTILE UNLOCKED · 0.38s MATCH
                    </div>
                    <div className="text-[13px] text-[#464555]">
                      Validated {user.name} for {passes[0]?.eventTitle || 'Event'}.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Card 2: Read-Only Web3 Verification Key */}
          <section className="bg-[#ffffff] rounded-3xl p-6 sm:p-8 shadow-sm border border-[#efeeec] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#e9e8e6] flex items-center justify-center text-[#3525cd]">
                  <span className="material-symbols-outlined text-[24px]">
                    account_balance_wallet
                  </span>
                </div>
                <div>
                  <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                    Connected Web3 Verification Key
                  </h3>
                  <span className="text-[12px] text-[#777587]">
                    Read-Only Non-Custodial Identity · Polygon L2 Mainnet
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#f4f3f1] rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[12px] text-[#464555] font-medium">
                  Verified Active Signer
                </div>
                <div className="text-[15px] font-mono font-bold text-[#1a1c1b]">
                  {user.walletAddress.slice(0, 14)}...
                  {user.walletAddress.slice(-6)}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyWallet}
                className="px-3.5 py-2 rounded-xl bg-[#ffffff] hover:bg-[#e9e8e6] text-[12px] font-bold text-[#1a1c1b] flex items-center gap-1.5 shadow-xs"
              >
                <span className="material-symbols-outlined text-[15px]">
                  content_copy
                </span>
                <span>Copy Address</span>
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#e9e8e6]/65 text-[13px] text-[#464555] leading-relaxed">
              <strong className="text-[#3525cd] block mb-1">
                Strict Non-Custodial Verification Notice
              </strong>
              Your wallet signs cryptographic proof of ticket ownership only.
              Cryptocurrency is never requested, accepted, or spent on TixChain.
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={switchWalletSigner}
                className="px-5 py-2.5 rounded-xl bg-[#f4f3f1] hover:bg-[#e9e8e6] text-[#1a1c1b] text-[13px] font-bold flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">
                  swap_horiz
                </span>
                <span>Switch Signer Wallet</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAuditModal(true)}
                className="px-5 py-2.5 rounded-xl bg-[#e2dfff] hover:bg-[#c3c0ff] text-[#0f0069] text-[13px] font-bold flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">
                  receipt_long
                </span>
                <span>View Session Audit Logs</span>
              </button>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 Cols): Active Pass Vault & Saved Payment Cards */}
        <div className="lg:col-span-5 space-y-6">
          {/* Active Pass Vault Summary */}
          <section className="bg-[#ffffff] rounded-3xl p-6 shadow-sm border border-[#efeeec] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3525cd]">
                  Cryptographic Stubs
                </span>
                <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                  Active Pass Vault ({passes.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRoute('my-tickets')}
                className="text-[13px] font-bold text-[#3525cd] hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {passes.slice(0, 3).map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl bg-[#f4f3f1] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-bold text-[#1a1c1b]">
                        {p.eventTitle}
                      </div>
                      <div className="text-[12px] text-[#464555]">
                        {p.tierName} · {p.seatLabel}
                      </div>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-[#006c49]">
                      {p.securityCode}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-mono text-[#777587]">
                      {p.polygonTxHash.slice(0, 12)}...
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalPass(p)}
                      className="px-3.5 py-1.5 rounded-full bg-[#3525cd] text-white text-[12px] font-bold hover:bg-[#4f46e5]"
                    >
                      Open Fast QR
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Payment & Account Security */}
          <section className="bg-[#ffffff] rounded-3xl p-6 shadow-sm border border-[#efeeec] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Saved Fiat Payment Vault
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCardModal(true)}
                className="px-3 py-1.5 rounded-xl bg-[#e2dfff] text-[#0f0069] text-[12px] font-bold hover:bg-[#c3c0ff]"
              >
                + Add Card
              </button>
            </div>

            <div className="space-y-2.5">
              {user.savedCards.map((card) => (
                <div
                  key={card.id}
                  className="p-3.5 rounded-xl bg-[#f4f3f1] flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[#3525cd]">
                      credit_card
                    </span>
                    <div>
                      <div className="text-[14px] font-bold text-[#1a1c1b]">
                        {card.brand} •••• {card.last4}
                      </div>
                      <div className="text-[12px] text-[#777587]">
                        Expires {card.expiry} · Stripe Tokenized
                      </div>
                    </div>
                  </div>
                  {card.isDefault && (
                    <span className="text-[11px] font-bold text-[#006c49]">
                      Default
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Interactive Fast QR Modal */}
      {modalPass && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#ffffff] rounded-3xl max-w-sm w-full p-7 shadow-2xl space-y-5 text-center">
            <div className="flex items-center justify-between text-left">
              <div>
                <h3 className="text-[18px] font-bold text-[#1a1c1b]">
                  {modalPass.eventTitle}
                </h3>
                <p className="text-[12px] text-[#464555]">
                  {modalPass.gate} · {modalPass.seatLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalPass(null)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="flex justify-center py-2">
              <DynamicQRCode
                seed={`${modalPass.tokenNumber}-${modalPass.polygonTxHash}`}
                size={180}
              />
            </div>

            <div className="text-[12px] font-mono text-[#3525cd] bg-[#f4f3f1] p-2.5 rounded-xl">
              Hash: {modalPass.polygonTxHash}
            </div>

            <button
              type="button"
              onClick={() => {
                setModalPass(null);
                setRoute('my-tickets');
              }}
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Open Full Pass Stub
            </button>
          </div>
        </div>
      )}

      {/* Session Audit Logs Modal */}
      {showAuditModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Cryptographic Session Audit
              </h3>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-2 text-[12px] font-mono bg-[#f4f3f1] p-4 rounded-2xl text-[#1a1c1b]">
              <div>[OK] Polygon L2 Read-Only Binding Active</div>
              <div>[OK] Enclave Face Hash: {user.biometricHash.slice(0, 18)}...</div>
              <div>[OK] Anti-Scalp Contract Cap: +10% MSRP</div>
              <div>[OK] 0 Unauthorized Signature Requests</div>
            </div>
            <button
              type="button"
              onClick={() => setShowAuditModal(false)}
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Add Card Modal */}
      {showAddCardModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddCard}
            className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Add Fiat Payment Card
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCardModal(false)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                Card Network
              </label>
              <select
                value={newBrand}
                onChange={(e) =>
                  setNewBrand(e.target.value as 'Visa' | 'Mastercard' | 'Amex')
                }
                className="w-full h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px] font-semibold"
              >
                <option value="Visa">Visa</option>
                <option value="Mastercard">Mastercard</option>
                <option value="Amex">American Express</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Last 4 Digits
                </label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={newLast4}
                  onChange={(e) => setNewLast4(e.target.value)}
                  placeholder="7731"
                  className="w-full h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px] font-mono"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Expiry (MM/YY)
                </label>
                <input
                  type="text"
                  required
                  value={newExpiry}
                  onChange={(e) => setNewExpiry(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px] font-mono"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Save Card to Stripe Vault
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
