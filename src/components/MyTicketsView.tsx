import React, { useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { PassItem } from '../types/tixchain';
import { BlockchainTrackerPanel } from './BlockchainTrackerPanel';
import { DynamicQRCode } from './DynamicQRCode';

export const MyTicketsView: React.FC = () => {
  const {
    passes,
    events,
    user,
    assignPassGuest,
    markPassAddedToWallet,
    markPassCheckedIn,
    resellPass,
    refundPass,
    setRoute,
    pushToast,
  } = useTixChain();

  const [selectedPassId, setSelectedPassId] = useState<string>(
    passes[0]?.id || ''
  );
  const [transferTarget, setTransferTarget] = useState<PassItem | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [resaleTarget, setResaleTarget] = useState<PassItem | null>(null);
  const [resalePrice, setResalePrice] = useState('');
  const [resaleFeedback, setResaleFeedback] = useState<string | null>(null);
  const [refundTarget, setRefundTarget] = useState<PassItem | null>(null);
  const [gateSimState, setGateSimState] = useState<
    'idle' | 'scanning' | 'verified'
  >('idle');

  const activePass =
    passes.find((p) => p.id === selectedPassId) || passes[0] || null;
  const secondaryPasses = passes.filter((p) => p.id !== activePass?.id);

  const handleTriggerGateDemo = () => {
    if (!activePass) return;
    setGateSimState('scanning');
    window.setTimeout(() => {
      setGateSimState('verified');
      markPassCheckedIn(activePass.id);
      pushToast(
        'Turnstile Unlocked (0.38s)',
        `Face Pass verified for ${activePass.holderName} at ${activePass.gate}.`,
        'success'
      );
    }, 800);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTarget || !guestName.trim() || !guestEmail.trim()) return;
    assignPassGuest(transferTarget.id, guestName.trim(), guestEmail.trim());
    setTransferTarget(null);
    setGuestName('');
    setGuestEmail('');
  };

  if (!user.signedIn) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-[#ffffff] rounded-3xl p-8 shadow-sm border border-[#efeeec] space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#e2dfff] text-[#3525cd] flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">
              confirmation_number
            </span>
          </div>
          <h1 className="text-[24px] font-extrabold text-[#1a1c1b]">
            Sign In to View Your Tickets
          </h1>
          <p className="text-[14px] text-[#464555]">
            Your passes and Face Pass QR codes are protected behind your personal account.
          </p>
          <button
            type="button"
            onClick={() => setRoute('auth')}
            className="w-full h-12 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
          >
            Sign In / Create Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 pt-8 pb-16 space-y-8">
      {/* Celebration Intro Banner */}
      <div className="bg-gradient-to-r from-[#e2dfff] via-[#ffffff] to-[#6cf8bb]/45 p-7 sm:p-9 rounded-3xl shadow-sm border border-[#efeeec] relative overflow-hidden">
        <div className="max-w-2xl space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#006c49]">
            <span className="material-symbols-outlined material-symbols-filled text-[19px]">
              celebration
            </span>
            <span>Official Passes Issued · {passes.length} Active in Vault</span>
          </div>
          <h1 className="text-[30px] sm:text-[38px] font-extrabold text-[#1a1c1b] leading-tight">
            You&apos;re All Set, {user.name.split(' ')[0]}!
          </h1>
          <p className="text-[16px] text-[#464555]">
            Save to Apple or Google Wallet, print a high-contrast paper pass, or
            walk straight through the turnstile with your Face Pass.
          </p>
        </div>
      </div>

      {/* Pass Switcher Tabs if multiple passes exist */}
      {passes.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-print">
          {passes.map((p, idx) => {
            const selected = activePass?.id === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPassId(p.id);
                  setGateSimState('idle');
                }}
                className={`px-4 py-2 rounded-full text-[13px] font-bold shrink-0 transition-colors ${
                  selected
                    ? 'bg-[#3525cd] text-white'
                    : 'bg-[#f4f3f1] text-[#464555] hover:bg-[#e9e8e6]'
                }`}
              >
                Pass {idx + 1}: #{p.securityCode} ({p.status})
              </button>
            );
          })}
        </div>
      )}

      {!activePass ? (
        <div className="bg-[#ffffff] rounded-2xl p-12 text-center border border-[#efeeec]">
          <h2 className="text-[22px] font-bold text-[#1a1c1b]">
            No Passes in Your Vault Yet
          </h2>
          <p className="text-[15px] text-[#464555] mt-1">
            Explore upcoming community concerts and festivals to book your
            first fair-priced ticket.
          </p>
          <button
            type="button"
            onClick={() => setRoute('explore')}
            className="mt-4 px-6 py-3 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
          >
            Explore Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Scalloped Digital Ticket Stub (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[#ffffff] rounded-2xl shadow-[0_14px_38px_rgba(40,35,30,0.08)] overflow-hidden border border-[#efeeec]">
              <div className="h-3 w-full bg-gradient-to-r from-[#3525cd] to-[#006c49]" />

              {/* Top Stub Half */}
              <div className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-bold">
                  <span className="text-[#006c49] flex items-center gap-1.5 font-mono">
                    <span className="material-symbols-outlined text-[17px]">
                      verified_user
                    </span>
                    Token #{activePass.tokenNumber}
                  </span>
                  <span className="text-[#464555]">
                    Status: {activePass.status}
                  </span>
                </div>

                <div>
                  <h2 className="text-[26px] sm:text-[30px] font-extrabold text-[#1a1c1b] leading-tight">
                    {activePass.eventTitle}
                  </h2>
                  <p className="text-[15px] font-semibold text-[#3525cd] mt-1.5 flex items-center gap-2">
                    <span className="material-symbols-outlined text-[19px]">
                      calendar_today
                    </span>
                    <span>
                      {activePass.eventDate} · {activePass.venue}
                    </span>
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-[#f4f3f1] p-3.5 rounded-xl">
                    <span className="text-[11px] font-semibold text-[#464555] block">
                      Assigned Gate
                    </span>
                    <span className="text-[17px] font-bold text-[#1a1c1b] flex items-center gap-1 mt-0.5">
                      {activePass.gate}
                    </span>
                  </div>
                  <div className="bg-[#f4f3f1] p-3.5 rounded-xl">
                    <span className="text-[11px] font-semibold text-[#464555] block">
                      Viewing Area
                    </span>
                    <span className="text-[17px] font-bold text-[#1a1c1b] block mt-0.5">
                      {activePass.section}
                    </span>
                    <span className="text-[12px] text-[#464555]">
                      {activePass.seatLabel}
                    </span>
                  </div>
                  <div className="bg-[#f4f3f1] p-3.5 rounded-xl">
                    <span className="text-[11px] font-semibold text-[#464555] block">
                      Security Code
                    </span>
                    <span className="text-[17px] font-bold font-mono text-[#3525cd] block mt-0.5">
                      {activePass.securityCode}
                    </span>
                    <span className="text-[12px] text-[#006c49] font-semibold">
                      Anti-Scalp Capped
                    </span>
                  </div>
                </div>
              </div>

              {/* Scalloped Tear Divider */}
              <div className="relative w-full h-8 bg-[#f4f3f1] flex items-center px-6">
                <div className="absolute -left-4 w-8 h-8 rounded-full bg-[#faf9f7]" />
                <div className="w-full border-t-2 border-dashed border-[#c7c4d8]" />
                <div className="absolute -right-4 w-8 h-8 rounded-full bg-[#faf9f7]" />
              </div>

              {/* Bottom Stub Half: Face Pass + Dynamic QR */}
              <div className="p-6 sm:p-8 bg-[#f4f3f1] space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  <div className="sm:col-span-7 bg-[#ffffff] p-4 rounded-xl flex items-center gap-4 shadow-xs">
                    <div className="relative shrink-0">
                      <img
                        src={user.avatarUrl}
                        alt={activePass.assignedGuestName || activePass.holderName}
                        referrerPolicy="no-referrer"
                        className="w-18 h-18 rounded-full object-cover"
                      />
                      <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#006c49] text-white flex items-center justify-center">
                        <span className="material-symbols-outlined text-[14px]">
                          face
                        </span>
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-[#777587] block">
                        Registered Passholder
                      </span>
                      <div className="text-[18px] font-bold text-[#1a1c1b] truncate">
                        {activePass.assignedGuestName || activePass.holderName}
                      </div>
                      <div className="text-[12px] font-bold text-[#006c49] mt-0.5">
                        {activePass.facePassVerified
                          ? 'Face Pass Ready · Offline Token Matched'
                          : 'QR Entry Ready · Assign Guest Face Pass'}
                      </div>
                      <div className="text-[11px] font-mono text-[#777587] mt-1 truncate">
                        Polygon: {activePass.polygonTxHash}
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-5 bg-[#ffffff] p-4 rounded-xl flex items-center justify-center shadow-xs">
                    <DynamicQRCode
                      seed={`${activePass.tokenNumber}-${activePass.polygonTxHash}`}
                      size={110}
                    />
                  </div>
                </div>

                {/* Offline Guarantee Notice */}
                <div className="bg-[#ffddb8]/45 p-4 rounded-xl flex items-start gap-3 text-[#2a1700]">
                  <span className="material-symbols-outlined text-[#684000] text-[22px] shrink-0 mt-0.5">
                    wifi_off
                  </span>
                  <div className="text-[13px] leading-snug">
                    <strong className="block text-[#684000]">
                      No Internet at the Venue? No Problem!
                    </strong>
                    Both your Face Pass hash and offline rotating QR token are
                    cached locally on your device and venue turnstiles.
                  </div>
                </div>
              </div>
            </div>

            {/* Other Passes in Vault */}
            {secondaryPasses.map((sp) => (
              <div
                key={sp.id}
                className="bg-[#ffffff] p-5 rounded-2xl border border-[#efeeec] flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[#e2dfff] text-[#3525cd] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[21px]">
                      confirmation_number
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[16px] font-bold text-[#1a1c1b] truncate">
                      {sp.tierName} · #{sp.securityCode}
                    </div>
                    <p className="text-[13px] text-[#464555] truncate">
                      {sp.assignedGuestName
                        ? `Assigned to ${sp.assignedGuestName} (${sp.assignedGuestEmail})`
                        : `Unassigned Guest Pass · ${sp.gate} · ${sp.seatLabel}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedPassId(sp.id)}
                    className="px-3.5 py-2 rounded-full bg-[#f4f3f1] text-[#1a1c1b] text-[13px] font-semibold hover:bg-[#e9e8e6]"
                  >
                    Inspect Stub
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransferTarget(sp)}
                    className="px-4 py-2 rounded-full bg-[#3525cd] text-white text-[13px] font-bold hover:bg-[#4f46e5] flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      send
                    </span>
                    <span>
                      {sp.assignedGuestName ? 'Reassign' : 'Assign Guest'}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT: Pass Actions & Gate Check-In Preview (5 cols) */}
          <div className="lg:col-span-5 space-y-5 no-print">
            {/* Pass Actions */}
            <div className="bg-[#ffffff] p-6 rounded-2xl shadow-sm border border-[#efeeec] space-y-4">
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Pass Actions
              </h3>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => markPassAddedToWallet(activePass.id)}
                  className="w-full h-13 px-5 rounded-full bg-[#1a1c1b] hover:opacity-90 text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-all"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    account_balance_wallet
                  </span>
                  <span>
                    {activePass.addedToWallet
                      ? 'Saved in Apple / Google Wallet'
                      : 'Add to Apple Wallet / Google Wallet'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full h-13 px-5 rounded-full bg-[#e9e8e6] hover:bg-[#e3e2e0] text-[#1a1c1b] font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    print
                  </span>
                  <span>Print Friendly Paper Pass</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTransferTarget(activePass)}
                  className="w-full h-13 px-5 rounded-full bg-[#e2dfff] hover:bg-[#c3c0ff] text-[#0f0069] font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    card_giftcard
                  </span>
                  <span>Send Pass to a Friend ($0.00 Fee)</span>
                </button>

                {activePass.status !== 'Checked In' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResaleTarget(activePass);
                        setResalePrice(String(activePass.pricePaid));
                        setResaleFeedback(null);
                      }}
                      className="h-11 px-4 rounded-full bg-[#f4f3f1] hover:bg-[#e9e8e6] text-[#1a1c1b] font-bold text-[13px] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px] text-[#006c49]">
                        sell
                      </span>
                      <span>Fair Resale</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefundTarget(activePass)}
                      className="h-11 px-4 rounded-full bg-[#ffdad6]/60 hover:bg-[#ffdad6] text-[#93000a] font-bold text-[13px] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        currency_exchange
                      </span>
                      <span>100% Refund</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Interactive Gate Check-In Simulator */}
            <div className="bg-[#ffffff] p-6 rounded-2xl shadow-sm border border-[#efeeec] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                  Gate Check-in Preview
                </h3>
                <span className="text-[12px] font-bold text-[#006c49]">
                  1-Sec Turnstile Demo
                </span>
              </div>
              <p className="text-[14px] text-[#464555]">
                Preview how fast your Face Pass unlocks the venue turnstile on
                arrival.
              </p>

              <div className="bg-[#2f3130] text-[#f1f1ef] p-6 rounded-2xl min-h-[170px] flex flex-col items-center justify-center text-center">
                {gateSimState === 'idle' && (
                  <div className="space-y-2">
                    <div className="w-13 h-13 mx-auto rounded-full bg-white/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-[28px]">
                        videocam
                      </span>
                    </div>
                    <div className="text-[15px] font-bold">
                      {activePass.gate} Camera Standing By
                    </div>
                    <div className="text-[12px] text-[#dadad8]">
                      Ready to welcome {activePass.holderName}
                    </div>
                  </div>
                )}

                {gateSimState === 'scanning' && (
                  <div className="space-y-2">
                    <div className="w-13 h-13 mx-auto rounded-full bg-[#3525cd] flex items-center justify-center">
                      <span className="material-symbols-outlined text-[28px]">
                        face
                      </span>
                    </div>
                    <div className="text-[15px] font-bold text-[#c3c0ff]">
                      Matching Local Enclave Hash...
                    </div>
                  </div>
                )}

                {gateSimState === 'verified' && (
                  <div className="space-y-2">
                    <div className="w-14 h-14 mx-auto rounded-full bg-[#6ffbbe] text-[#002113] flex items-center justify-center">
                      <span className="material-symbols-outlined material-symbols-filled text-[32px]">
                        check_circle
                      </span>
                    </div>
                    <div className="text-[17px] font-bold text-[#6ffbbe]">
                      Smile Verified! Turnstile Unlocked
                    </div>
                    <div className="text-[12px] text-[#dadad8]">
                      0.38s Match · Welcome to {activePass.venue}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleTriggerGateDemo}
                className="w-full h-12 rounded-full bg-[#006c49] hover:bg-[#00714d] text-white font-bold text-[14px] flex items-center justify-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]">
                  sensors
                </span>
                <span>Simulate Turnstile Entry</span>
              </button>
            </div>

            {/* Event Day 3-Step Guide & Greeter Escort */}
            <div className="bg-[#f4f3f1] p-6 rounded-2xl space-y-4">
              <h3 className="text-[17px] font-bold text-[#1a1c1b]">
                3-Step Event Day Guide
              </h3>
              <ol className="space-y-2.5 text-[13px] text-[#464555]">
                <li>
                  <strong className="text-[#1a1c1b]">1. Arrive Relaxed:</strong>{' '}
                  Head toward {activePass.gate} using flat paved walkways.
                </li>
                <li>
                  <strong className="text-[#1a1c1b]">
                    2. Look or Tap:
                  </strong>{' '}
                  Glance at the green Face Pass lane or flash your rotating QR.
                </li>
                <li>
                  <strong className="text-[#1a1c1b]">
                    3. Enjoy the Show:
                  </strong>{' '}
                  Companion ushers are stationed at every aisle.
                </li>
              </ol>
              <button
                type="button"
                onClick={() =>
                  pushToast(
                    'Greeter Escort Requested',
                    `Accessible hospitality escort scheduled at ${activePass.gate}.`,
                    'info'
                  )
                }
                className="w-full h-11 rounded-full bg-[#ffffff] text-[#3525cd] font-bold text-[13px] shadow-xs hover:bg-[#e2dfff] transition-colors"
              >
                Request Accessible Greeter Escort
              </button>
            </div>
          </div>
        </div>
      )}

      {activePass && <BlockchainTrackerPanel pass={activePass} />}

      {/* Free Friend Transfer Modal */}
      {transferTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleTransferSubmit}
            className="bg-[#ffffff] rounded-3xl max-w-md w-full p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                Free Friend Transfer ($0.00)
              </h3>
              <button
                type="button"
                onClick={() => setTransferTarget(null)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-[13px] text-[#464555]">
              Assign pass <strong>#{transferTarget.securityCode}</strong> (
              {transferTarget.tierName}) directly to a friend or family member.
              Anti-scalp rules prevent any markup.
            </p>
            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                Recipient Full Name
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Jamie Taylor"
                className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                Recipient Email
              </label>
              <input
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="jamie@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px]"
            >
              Confirm Free Pass Transfer
            </button>
          </form>
        </div>
      )}

      {/* Fair Resale (Anti-Scalp Cap) Modal */}
      {resaleTarget && (() => {
        const ev = events.find((e) => e.id === resaleTarget.eventId);
        const capPct = ev?.resaleCapPercent ?? 10;
        const maxAllowed =
          Math.round(resaleTarget.pricePaid * (1 + capPct / 100) * 100) / 100;
        const parsedAsking = Number(resalePrice) || 0;
        const exceedsCap =
          (ev?.enforceCeiling ?? true) && parsedAsking > maxAllowed;

        return (
          <div
            className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = resellPass(resaleTarget.id, Number(resalePrice));
                if (res.ok) {
                  setResaleTarget(null);
                  setResaleFeedback(null);
                } else {
                  setResaleFeedback(res.message);
                }
              }}
              className="bg-[#ffffff] rounded-3xl max-w-md w-full p-7 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                  Fair Resale Marketplace
                </h3>
                <button
                  type="button"
                  onClick={() => setResaleTarget(null)}
                  className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#f4f3f1] text-[13px] space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#464555]">Original Face Value:</span>
                  <strong className="tabular-nums">
                    ${resaleTarget.pricePaid.toFixed(2)} USD
                  </strong>
                </div>
                <div className="flex justify-between text-[#006c49]">
                  <span>Smart Contract Ceiling (+{capPct}%):</span>
                  <strong className="tabular-nums">
                    ${maxAllowed.toFixed(2)} Max
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Your Asking Price (USD)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={1}
                  required
                  value={resalePrice}
                  onChange={(e) => {
                    setResalePrice(e.target.value);
                    setResaleFeedback(null);
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[15px] font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                />
                <div className="flex flex-wrap gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResalePrice(String(resaleTarget.pricePaid));
                      setResaleFeedback(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#efeeec] text-[11px] font-bold text-[#1a1c1b]"
                  >
                    Face Value (${resaleTarget.pricePaid})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setResalePrice(String(maxAllowed));
                      setResaleFeedback(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[#e2dfff] text-[11px] font-bold text-[#0f0069]"
                  >
                    Max Cap (${maxAllowed})
                  </button>
                </div>
              </div>

              {(exceedsCap || resaleFeedback) && (
                <div className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-[12px] font-semibold">
                  {resaleFeedback ||
                    `Warning: $${parsedAsking.toFixed(
                      2
                    )} exceeds the +${capPct}% anti-scalp limit ($${maxAllowed.toFixed(
                      2
                    )}). Listing will be blocked by the smart contract.`}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-12 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px]"
              >
                List Pass at ${Number(resalePrice || 0).toFixed(2)} USD
              </button>
            </form>
          </div>
        );
      })()}

      {/* 100% Refund Confirmation Modal */}
      {refundTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#ffffff] rounded-3xl max-w-md w-full p-7 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                Request 100% Face-Value Refund
              </h3>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-[14px] text-[#464555] leading-relaxed">
              Cancel pass <strong>#{refundTarget.securityCode}</strong> (
              {refundTarget.tierName}) and refund{' '}
              <strong className="text-[#006c49]">
                ${refundTarget.pricePaid.toFixed(2)} USD
              </strong>{' '}
              back to your original fiat payment method? Your seat returns to
              verified primary inventory immediately.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="flex-1 h-11 rounded-full bg-[#efeeec] text-[#1a1c1b] font-bold text-[14px]"
              >
                Keep Pass
              </button>
              <button
                type="button"
                onClick={() => {
                  refundPass(refundTarget.id);
                  setRefundTarget(null);
                }}
                className="flex-1 h-11 rounded-full bg-[#ba1a1a] hover:bg-[#93000a] text-white font-bold text-[14px]"
              >
                Confirm Refund
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
