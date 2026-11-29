import React, { useEffect, useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { PassItem, PaymentMethod } from '../types/tixchain';
import { DynamicQRCode } from './DynamicQRCode';

export const CheckoutView: React.FC = () => {
  const {
    selectedEvent,
    cart,
    accessibleSeating,
    user,
    setRoute,
    clearCartForEvent,
    completeFiatCheckout,
    enrollFacePass,
    pushToast,
  } = useTixChain();

  const [attendeeName, setAttendeeName] = useState(user.name);
  const [attendeeEmail, setAttendeeEmail] = useState(user.email);
  const [attendeePhone, setAttendeePhone] = useState(user.phone);

  useEffect(() => {
    setAttendeeName(user.name);
    setAttendeeEmail(user.email);
    setAttendeePhone(user.phone);
  }, [user.name, user.email, user.phone]);
  const [holdTogether, setHoldTogether] = useState(true);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cc');
  const [selectedCardId, setSelectedCardId] = useState(
    user.savedCards[0]?.id || 'new'
  );
  const [cardNumber, setCardNumber] = useState('4111 •••• •••• 9021');
  const [cardExp, setCardExp] = useState('08 / 29');
  const [cardCvc, setCardCvc] = useState('842');
  const [selectedBank, setSelectedBank] = useState('Chase Checking VA');

  const [qrisSeconds, setQrisSeconds] = useState(15 * 60);
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [scanningFace, setScanningFace] = useState(false);
  const [mintedPasses, setMintedPasses] = useState<PassItem[] | null>(null);
  const [isMinting, setIsMinting] = useState(false);

  useEffect(() => {
    if (paymentMethod !== 'qris') return;
    const interval = window.setInterval(() => {
      setQrisSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [paymentMethod]);

  const qrisFormatted = useMemo(() => {
    const mins = Math.floor(qrisSeconds / 60);
    const secs = qrisSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  }, [qrisSeconds]);

  const summary = useMemo(() => {
    let totalCount = 0;
    let subtotal = 0;
    const rows = selectedEvent.tiers
      .map((tier) => {
        const qty = cart[tier.id] || 0;
        totalCount += qty;
        subtotal += qty * tier.price;
        return { tier, qty, lineTotal: qty * tier.price };
      })
      .filter((r) => r.qty > 0);
    const serviceFee = totalCount > 0 ? 6 : 0;
    const total = subtotal + serviceFee;
    return { totalCount, subtotal, serviceFee, total, rows };
  }, [selectedEvent, cart]);

  const handleFaceRescan = () => {
    setScanningFace(true);
    window.setTimeout(() => {
      setScanningFace(false);
      enrollFacePass();
      setShowFaceModal(false);
    }, 950);
  };

  const handleCompletePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.totalCount === 0) {
      pushToast(
        'Cart is empty',
        'Please select at least 1 ticket before completing checkout.',
        'warning'
      );
      setRoute('details');
      return;
    }

    setIsMinting(true);
    let paymentSummary = 'Visa •••• 4821';
    if (paymentMethod === 'cc') {
      const card = user.savedCards.find((c) => c.id === selectedCardId);
      paymentSummary = card
        ? `${card.brand} •••• ${card.last4}`
        : `Card •••• ${cardNumber.slice(-4) || '9021'}`;
    } else if (paymentMethod === 'qris') {
      paymentSummary = 'QRIS Instant Pay';
    } else {
      paymentSummary = `${selectedBank}`;
    }

    window.setTimeout(() => {
      const minted = completeFiatCheckout({
        attendeeName,
        attendeeEmail,
        attendeePhone,
        paymentMethod,
        paymentSummary,
        holdTogether,
        guestName,
        guestEmail,
      });
      setIsMinting(false);
      setMintedPasses(minted);
      if (minted.length > 0) {
        clearCartForEvent();
        pushToast(
          'Fiat Payment Settled & Passes Minted',
          `${minted.length} official pass${minted.length > 1 ? 'es' : ''} anchored on Polygon L2.`,
          'success'
        );
      }
    }, 650);
  };

  if (!user.signedIn) {
    return (
      <div className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-[#ffffff] rounded-3xl p-8 shadow-sm border border-[#efeeec] space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#e2dfff] text-[#3525cd] flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">lock</span>
          </div>
          <h1 className="text-[24px] font-extrabold text-[#1a1c1b]">
            Sign In Required to Buy Tickets
          </h1>
          <p className="text-[14px] text-[#464555]">
            Please sign in or create an account so your passes can be bound to your verified passholder vault.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setRoute('details')}
              className="flex-1 h-12 rounded-full bg-[#efeeec] text-[#1a1c1b] font-bold text-[14px]"
            >
              Back to Event
            </button>
            <button
              type="button"
              onClick={() => setRoute('auth')}
              className="flex-1 h-12 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Sign In / Register
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-6 pt-8 pb-16">
      {/* Back Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={() => setRoute('details')}
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#464555] hover:text-[#3525cd] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">
            arrow_back
          </span>
          Back to Seat Selection
        </button>

        <span className="text-[13px] font-semibold text-[#006c49]">
          Step 3 of 4 · Safe Fiat Checkout
        </span>
      </div>

      {/* Fiat-Only Guarantee Banner */}
      <div className="rounded-2xl bg-[#f4f3f1] p-5 sm:p-6 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#006c49] text-white flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">
              credit_card
            </span>
          </div>
          <div>
            <h1 className="text-[20px] font-bold text-[#1a1c1b]">
              Fiat-Only Guaranteed Checkout
            </h1>
            <p className="text-[14px] text-[#464555] mt-0.5 max-w-2xl">
              Pay simply with Credit Card, QRIS, or Direct Debit. Cryptocurrency
              is never accepted or spent. Polygon L2 operates silently in the
              background solely to mint your tamper-proof ownership receipt.
            </p>
          </div>
        </div>

        <div className="bg-[#ffffff] px-4 py-3 rounded-xl flex items-center gap-3 shrink-0 shadow-xs">
          <span className="material-symbols-outlined text-[#006c49] text-[22px]">
            verified_user
          </span>
          <div>
            <div className="text-[13px] font-bold text-[#1a1c1b]">
              Polygon L2 Anchor
            </div>
            <div className="text-[12px] text-[#777587]">
              Zero Gas Fees Charged
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleCompletePurchase}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left Column (7 cols): Attendee, Face Pass & Fiat Payment Methods */}
        <div className="lg:col-span-7 space-y-6">
          {/* Section 1: Attendee Information */}
          <div className="bg-[#ffffff] rounded-2xl p-6 sm:p-7 shadow-xs border border-[#efeeec] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-lg bg-[#e2dfff] text-[#3525cd] flex items-center justify-center font-bold text-[14px]">
                  1
                </span>
                <div>
                  <h2 className="text-[20px] font-bold text-[#1a1c1b]">
                    Who is Attending?
                  </h2>
                  <p className="text-[13px] text-[#464555]">
                    Tickets are bound to this verified passholder profile.
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-bold text-[#006c49]">
                Verified Identity
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1.5">
                  Full Legal Name (Matches ID)
                </label>
                <input
                  type="text"
                  required
                  value={attendeeName}
                  onChange={(e) => setAttendeeName(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-[#f4f3f1] text-[#1a1c1b] text-[15px] font-medium focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1.5">
                    Email for Receipt &amp; Pass Link
                  </label>
                  <input
                    type="email"
                    required
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-[#f4f3f1] text-[#1a1c1b] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1.5">
                    Mobile SMS Backup
                  </label>
                  <input
                    type="tel"
                    required
                    value={attendeePhone}
                    onChange={(e) => setAttendeePhone(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl bg-[#f4f3f1] text-[#1a1c1b] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                  />
                </div>
              </div>

              {summary.totalCount > 1 && (
                <div className="p-4 rounded-xl bg-[#f4f3f1] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-bold text-[#1a1c1b]">
                      Multi-Ticket Distribution ({summary.totalCount} passes)
                    </span>
                    <div className="flex items-center gap-2 bg-[#ffffff] p-1 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setHoldTogether(true)}
                        className={`px-3 py-1 rounded-md text-[12px] font-bold transition-colors ${
                          holdTogether
                            ? 'bg-[#3525cd] text-white'
                            : 'text-[#464555]'
                        }`}
                      >
                        Hold All Together
                      </button>
                      <button
                        type="button"
                        onClick={() => setHoldTogether(false)}
                        className={`px-3 py-1 rounded-md text-[12px] font-bold transition-colors ${
                          !holdTogether
                            ? 'bg-[#3525cd] text-white'
                            : 'text-[#464555]'
                        }`}
                      >
                        Send Guest Pass
                      </button>
                    </div>
                  </div>

                  {!holdTogether && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <input
                        type="text"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Companion Full Name"
                        className="h-11 px-3.5 rounded-xl bg-[#ffffff] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                      />
                      <input
                        type="email"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="Companion Email ($0.00 Transfer)"
                        className="h-11 px-3.5 rounded-xl bg-[#ffffff] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Mandatory Face Pass Binding Status */}
              <div className="p-4 rounded-xl bg-[#6cf8bb]/20 border border-[#006c49]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[#006c49] text-[24px] shrink-0 mt-0.5">
                    face
                  </span>
                  <div>
                    <div className="text-[14px] font-bold text-[#1a1c1b]">
                      {user.facePassEnrolled
                        ? 'Biometric Face Pass Bound & Active'
                        : 'One-Time Face Pass Required'}
                    </div>
                    <p className="text-[12px] text-[#464555] mt-0.5 font-mono">
                      Local Enclave Hash: {user.biometricHash.slice(0, 14)}...
                      {user.biometricHash.slice(-4)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFaceModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-[#ffffff] text-[#006c49] font-bold text-[12px] shadow-xs hover:bg-[#f4f3f1] shrink-0 transition-colors"
                >
                  {user.facePassEnrolled ? 'Verify / Re-scan' : 'Enroll Face Pass'}
                </button>
              </div>
            </div>
          </div>

          {/* Section 2: Fiat Payment Method Selector */}
          <div className="bg-[#ffffff] rounded-2xl p-6 sm:p-7 shadow-xs border border-[#efeeec] space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-lg bg-[#e2dfff] text-[#3525cd] flex items-center justify-center font-bold text-[14px]">
                2
              </span>
              <div>
                <h2 className="text-[20px] font-bold text-[#1a1c1b]">
                  Select Fiat Payment Method
                </h2>
                <p className="text-[13px] text-[#464555]">
                  Conventional consumer banking channels only.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('cc')}
                className={`p-4 rounded-xl text-left transition-all border ${
                  paymentMethod === 'cc'
                    ? 'bg-[#ffffff] border-[#3525cd] shadow-md text-[#3525cd]'
                    : 'bg-[#f4f3f1] border-transparent text-[#464555] hover:bg-[#efeeec]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="material-symbols-outlined text-[22px]">
                    credit_card
                  </span>
                  <span className="text-[11px] font-bold">Instant</span>
                </div>
                <div className="text-[15px] font-bold text-[#1a1c1b]">
                  Credit / Debit Card
                </div>
                <div className="text-[12px] text-[#464555]">
                  Visa, MC, Amex · 3DS
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('qris')}
                className={`p-4 rounded-xl text-left transition-all border ${
                  paymentMethod === 'qris'
                    ? 'bg-[#ffffff] border-[#3525cd] shadow-md text-[#3525cd]'
                    : 'bg-[#f4f3f1] border-transparent text-[#464555] hover:bg-[#efeeec]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="material-symbols-outlined text-[22px]">
                    qr_code_2
                  </span>
                  <span className="text-[11px] font-bold text-[#006c49]">
                    Zero Fee
                  </span>
                </div>
                <div className="text-[15px] font-bold text-[#1a1c1b]">
                  QRIS Instant
                </div>
                <div className="text-[12px] text-[#464555]">
                  BCA, GoPay, Livin, OVO
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('debit')}
                className={`p-4 rounded-xl text-left transition-all border ${
                  paymentMethod === 'debit'
                    ? 'bg-[#ffffff] border-[#3525cd] shadow-md text-[#3525cd]'
                    : 'bg-[#f4f3f1] border-transparent text-[#464555] hover:bg-[#efeeec]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="material-symbols-outlined text-[22px]">
                    account_balance
                  </span>
                  <span className="text-[11px] font-bold">Bank VA</span>
                </div>
                <div className="text-[15px] font-bold text-[#1a1c1b]">
                  Direct Debit &amp; VA
                </div>
                <div className="text-[12px] text-[#464555]">
                  ACH / Virtual Account
                </div>
              </button>
            </div>

            {/* Credit Card Pane */}
            {paymentMethod === 'cc' && (
              <div className="bg-[#f4f3f1] p-5 rounded-2xl space-y-4">
                <div className="flex flex-wrap gap-2">
                  {user.savedCards.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCardId(c.id)}
                      className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold flex items-center gap-2 transition-all ${
                        selectedCardId === c.id
                          ? 'bg-[#3525cd] text-white'
                          : 'bg-[#ffffff] text-[#1a1c1b]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        credit_card
                      </span>
                      <span>
                        {c.brand} •••• {c.last4} ({c.expiry})
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setSelectedCardId('new')}
                    className={`px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all ${
                      selectedCardId === 'new'
                        ? 'bg-[#3525cd] text-white'
                        : 'bg-[#ffffff] text-[#464555]'
                    }`}
                  >
                    + Use Another Card
                  </button>
                </div>

                {selectedCardId === 'new' && (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                        Card Number
                      </label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl bg-[#ffffff] text-[14px] font-mono focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                          Expiration
                        </label>
                        <input
                          type="text"
                          value={cardExp}
                          onChange={(e) => setCardExp(e.target.value)}
                          className="w-full h-12 px-4 rounded-xl bg-[#ffffff] text-[14px] font-mono focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                        />
                      </div>
                      <div>
                        <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                          Security Code (CVC)
                        </label>
                        <input
                          type="password"
                          maxLength={4}
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          className="w-full h-12 px-4 rounded-xl bg-[#ffffff] text-[14px] font-mono focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* QRIS Pane */}
            {paymentMethod === 'qris' && (
              <div className="bg-[#f4f3f1] p-5 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-bold text-[#1a1c1b]">
                    QRIS National Instant Payment (NMID: ID10293847)
                  </span>
                  <span className="text-[13px] font-bold text-[#006c49] tabular-nums">
                    Expires in {qrisFormatted}
                  </span>
                </div>
                <div className="bg-[#ffffff] p-5 rounded-xl flex flex-col sm:flex-row items-center gap-6">
                  <DynamicQRCode
                    seed={`qris-${selectedEvent.id}-${summary.total}`}
                    size={136}
                    showCountdown={false}
                  />
                  <div className="space-y-2 text-[14px] text-[#464555]">
                    <div className="font-bold text-[#1a1c1b]">
                      Scan with your banking or e-wallet app
                    </div>
                    <p>
                      Supports GoPay, OVO, BCA Mobile, Livin’ by Mandiri, and
                      all QRIS-compatible wallets. Amount{' '}
                      <strong className="text-[#1a1c1b] tabular-nums">
                        ${summary.total.toFixed(2)} USD
                      </strong>{' '}
                      locks immediately.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Direct Debit / Bank VA Pane */}
            {paymentMethod === 'debit' && (
              <div className="bg-[#f4f3f1] p-5 rounded-2xl space-y-3">
                <label className="block text-[13px] font-bold text-[#1a1c1b]">
                  Select Bank Virtual Account / Direct Debit
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full h-12 px-4 rounded-xl bg-[#ffffff] text-[14px] font-semibold text-[#1a1c1b] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                >
                  <option value="Chase Checking VA">
                    Chase Checking Virtual Account (Instant ACH)
                  </option>
                  <option value="Bank of America Direct">
                    Bank of America Direct Debit
                  </option>
                  <option value="BCA Virtual Account">
                    BCA Virtual Account (8800-4920-1129)
                  </option>
                  <option value="Mandiri Direct VA">
                    Mandiri Virtual Account (8902-1194-0041)
                  </option>
                </select>
                <p className="text-[12px] text-[#464555]">
                  No surcharges. Tickets mint automatically upon bank webhook
                  confirmation.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (5 cols): Sticky Summary & Ticket Allocation Hash */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
          <div className="bg-[#ffffff] rounded-2xl p-6 shadow-[0_12px_32px_rgba(40,35,30,0.07)] border border-[#efeeec] space-y-5">
            <div className="pb-4 border-b border-[#efeeec]">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#3525cd]">
                Ticket Allocation Preview
              </span>
              <h3 className="text-[20px] font-bold text-[#1a1c1b] mt-0.5">
                {selectedEvent.title}
              </h3>
              <p className="text-[13px] text-[#464555] mt-0.5">
                {selectedEvent.dateLabel} · {selectedEvent.venue}
              </p>
            </div>

            <div className="space-y-3">
              {summary.rows.map(({ tier, qty, lineTotal }) => (
                <div
                  key={tier.id}
                  className="flex items-start justify-between text-[14px]"
                >
                  <div>
                    <span className="font-bold text-[#1a1c1b]">
                      {qty}× {tier.name}
                    </span>
                    <span className="block text-[12px] font-mono text-[#777587]">
                      Pre-allocated {tier.tokenId} ·{' '}
                      {accessibleSeating ? 'Gate 4 ADA' : 'Gate 2'}
                    </span>
                  </div>
                  <span className="font-bold text-[#1a1c1b] tabular-nums">
                    ${lineTotal.toFixed(2)}
                  </span>
                </div>
              ))}

              <div className="pt-3 border-t border-dashed border-[#e3e2e0] flex justify-between text-[14px] text-[#464555]">
                <span>Verification &amp; Gas Subsidy</span>
                <span className="font-bold text-[#1a1c1b] tabular-nums">
                  ${summary.serviceFee.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="bg-[#f4f3f1] rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#464555]">
                  Total Charge (Fiat)
                </span>
                <div className="text-[28px] font-extrabold text-[#3525cd] tabular-nums">
                  ${summary.total.toFixed(2)}
                </div>
              </div>
              <div className="text-right text-[12px] text-[#006c49] font-semibold">
                +{selectedEvent.resaleCapPercent}% Resale Cap
                <span className="block text-[#777587] font-normal">
                  Smart Shield Active
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#f4f3f1] text-[12px] text-[#464555] flex items-center gap-3">
              <span className="material-symbols-outlined text-[#3525cd] text-[20px]">
                account_balance_wallet
              </span>
              <div className="min-w-0">
                <div className="font-bold text-[#1a1c1b]">
                  Read-Only Ownership Signer
                </div>
                <div className="font-mono truncate">
                  {user.walletAddress.slice(0, 12)}...
                  {user.walletAddress.slice(-6)}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isMinting}
              className="w-full h-14 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] disabled:opacity-70 text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-lg transition-all active:scale-[0.98]"
            >
              <span className="material-symbols-outlined text-[20px]">
                lock
              </span>
              <span>
                {isMinting
                  ? 'Settling Fiat & Anchoring Hash...'
                  : `Pay $${summary.total.toFixed(2)} USD & Issue Passes`}
              </span>
            </button>
          </div>
        </div>
      </form>

      {/* Face Pass Re-scan Modal */}
      {showFaceModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Local Face Pass Geometry Scan
              </h3>
              <button
                type="button"
                onClick={() => setShowFaceModal(false)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="relative h-64 rounded-2xl overflow-hidden bg-[#1a1c1b]">
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-90"
              />
              {scanningFace && (
                <div className="absolute inset-x-0 top-0 h-1 bg-[#6ffbbe] shadow-[0_0_16px_#6ffbbe] animate-scanline" />
              )}
              <div className="absolute bottom-3 left-3 right-3 bg-[#1a1c1b]/80 text-white px-3 py-2 rounded-xl text-[12px] font-mono">
                {scanningFace
                  ? 'Computing SHA-256 enclave mesh...'
                  : 'Aligned · Ready for instant turnstile capture'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleFaceRescan}
              disabled={scanningFace}
              className="w-full h-12 rounded-full bg-[#006c49] hover:bg-[#00714d] text-white font-bold text-[15px]"
            >
              {scanningFace ? 'Encrypting Locally...' : 'Capture & Lock Face Hash'}
            </button>
          </div>
        </div>
      )}

      {/* Minted Ticket Hash Confirmation Modal */}
      {mintedPasses && mintedPasses.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#ffffff] rounded-3xl max-w-lg w-full p-7 shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#6cf8bb] text-[#005236] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[28px]">
                  verified
                </span>
              </div>
              <div>
                <h3 className="text-[22px] font-extrabold text-[#1a1c1b]">
                  Fiat Payment Confirmed!
                </h3>
                <p className="text-[13px] text-[#464555]">
                  {mintedPasses.length} tamper-proof pass
                  {mintedPasses.length > 1 ? 'es' : ''} issued to your Pass
                  Vault.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto">
              {mintedPasses.map((p) => (
                <div
                  key={p.id}
                  className="p-3.5 rounded-xl bg-[#f4f3f1] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-[14px] font-bold text-[#1a1c1b]">
                      {p.tierName} · {p.seatLabel}
                    </div>
                    <div className="text-[12px] font-mono text-[#3525cd]">
                      Token #{p.tokenNumber} · Hash {p.polygonTxHash.slice(0, 12)}...
                    </div>
                  </div>
                  <span className="text-[12px] font-bold text-[#006c49]">
                    {p.gate}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => {
                  setMintedPasses(null);
                  setRoute('explore');
                }}
                className="h-12 px-5 rounded-full bg-[#efeeec] hover:bg-[#e3e2e0] text-[#1a1c1b] font-bold text-[14px]"
              >
                Explore Events
              </button>
              <button
                type="button"
                onClick={() => {
                  setMintedPasses(null);
                  setRoute('my-tickets');
                }}
                className="flex-1 h-12 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px] flex items-center justify-center gap-2"
              >
                <span>Open My Tickets &amp; Face Pass</span>
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
