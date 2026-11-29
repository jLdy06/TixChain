import React, { useMemo } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { EventArtwork } from './EventArtwork';

export const EventDetailsView: React.FC = () => {
  const {
    selectedEvent,
    cart,
    user,
    setTierQuantity,
    setExactTierQuantity,
    accessibleSeating,
    setAccessibleSeating,
    setRoute,
    pushToast,
  } = useTixChain();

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

  const handleContinueCheckout = () => {
    if (summary.totalCount === 0) {
      pushToast(
        'Select at least 1 ticket',
        'Choose a ticket tier or click a zone on the amphitheater plan.',
        'warning'
      );
      return;
    }
    setRoute('checkout');
  };

  const tier0 = selectedEvent.tiers[0];
  const tier1 = selectedEvent.tiers[1] || selectedEvent.tiers[0];
  const tier2 = selectedEvent.tiers[2] || selectedEvent.tiers[selectedEvent.tiers.length - 1];

  const selectMapZone = (tierId: string, label: string) => {
    const current = cart[tierId] || 0;
    if (current === 0) {
      setExactTierQuantity(tierId, 2);
    }
    pushToast(
      `${label} Highlighted`,
      'Updated ticket selection in your Order Summary.',
      'info'
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 pt-8 pb-16">
      {/* Breadcrumb Back Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <button
          type="button"
          onClick={() => setRoute('explore')}
          className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#464555] hover:text-[#3525cd] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">
            arrow_back
          </span>
          Back to All Events
        </button>

        <div className="text-[13px] font-semibold text-[#006c49] flex items-center gap-2">
          <span className="material-symbols-outlined text-[17px]">
            verified_user
          </span>
          <span>
            Official Rate · Resale Capped at +{selectedEvent.resaleCapPercent}%
          </span>
        </div>
      </div>

      {/* Hero Showcase Card */}
      <div className="rounded-2xl overflow-hidden bg-[#ffffff] shadow-[0_6px_26px_rgba(40,35,30,0.06)] mb-8 grid grid-cols-1 lg:grid-cols-12 border border-[#efeeec]">
        <div className="lg:col-span-5 relative min-h-[260px]">
          <EventArtwork event={selectedEvent} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-black/10" />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider text-[#3525cd] mb-1.5">
              {selectedEvent.category} · {selectedEvent.status}
            </div>
            <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#1a1c1b] leading-tight">
              {selectedEvent.title}
            </h1>
            <div className="mt-4 space-y-2 text-[15px] text-[#464555]">
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[#3525cd] text-[20px] shrink-0 mt-0.5">
                  calendar_today
                </span>
                <span>
                  <strong className="text-[#1a1c1b]">
                    {selectedEvent.dateLabel}
                  </strong>{' '}
                  · Doors {selectedEvent.doorsTime} ({selectedEvent.performanceTime})
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="material-symbols-outlined text-[#006c49] text-[20px] shrink-0 mt-0.5">
                  pin_drop
                </span>
                <span>
                  {selectedEvent.venue} · {selectedEvent.address}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#f4f3f1] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <span className="flex items-center gap-2 font-semibold text-[#006c49]">
              <span className="material-symbols-outlined text-[18px]">
                thumb_up
              </span>
              Protected by TixChain Verified Smart Shield ({selectedEvent.contractAddress})
            </span>
            <span className="font-semibold text-[#464555]">
              Zero Hidden Gas Fees
            </span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Selection Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Ticket Tiers, Accessibility, Map, Program, & Policies */}
        <div className="lg:col-span-7 space-y-6">
          {/* Interactive Ticket Tiers */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[22px] font-bold text-[#1a1c1b]">
                  Step 2: Select Your Tickets
                </h2>
                <p className="text-[14px] text-[#464555]">
                  Upfront fiat pricing protected against scalper bots. Max 6 per
                  order.
                </p>
              </div>
            </div>

            {selectedEvent.tiers.map((tier) => {
              const qty = cart[tier.id] || 0;
              const remaining = Math.max(0, tier.cap - tier.sold);
              const dotColor =
                tier.color === 'primary'
                  ? 'bg-[#3525cd]'
                  : tier.color === 'tertiary'
                  ? 'bg-[#885500]'
                  : 'bg-[#006c49]';

              return (
                <div
                  key={tier.id}
                  className={`bg-[#ffffff] rounded-2xl p-5 sm:p-6 transition-all border ${
                    qty > 0
                      ? 'border-[#3525cd] shadow-[0_6px_24px_rgba(53,37,205,0.09)]'
                      : 'border-[#efeeec] shadow-xs'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-md">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`w-3 h-3 rounded-full ${dotColor}`} />
                        <h3 className="text-[18px] font-bold text-[#1a1c1b]">
                          {tier.name}
                        </h3>
                        {tier.popular && (
                          <span className="px-2 py-0.5 rounded-full bg-[#e2dfff] text-[#3323cc] text-[11px] font-bold">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="text-[14px] text-[#464555] leading-relaxed">
                        {tier.description}
                      </p>
                      <div className="flex items-center gap-3 pt-1">
                        <span className="text-[22px] font-extrabold text-[#1a1c1b] tabular-nums">
                          ${tier.price.toFixed(2)}
                        </span>
                        <span className="text-[12px] text-[#464555] font-medium">
                          {tier.perks}
                        </span>
                      </div>
                    </div>

                    {/* Quantity Counter */}
                    <div className="flex flex-col items-center sm:items-end gap-1.5 shrink-0 bg-[#f4f3f1] p-3 rounded-xl">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#464555]">
                        Quantity
                      </span>
                      <div className="flex items-center gap-3 bg-[#ffffff] rounded-full p-1 shadow-xs">
                        <button
                          type="button"
                          onClick={() => setTierQuantity(tier.id, -1)}
                          aria-label={`Decrease ${tier.name}`}
                          className="w-10 h-10 rounded-full bg-[#efeeec] hover:bg-[#e3e2e0] text-[#1a1c1b] flex items-center justify-center transition-transform active:scale-90"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            remove
                          </span>
                        </button>
                        <span className="text-[18px] font-extrabold text-[#3525cd] w-7 text-center tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setTierQuantity(tier.id, 1)}
                          aria-label={`Increase ${tier.name}`}
                          className="w-10 h-10 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white flex items-center justify-center transition-transform active:scale-90 shadow-sm"
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            add
                          </span>
                        </button>
                      </div>
                      <span className="text-[12px] font-semibold text-[#006c49] tabular-nums">
                        {qty > 0
                          ? `${qty} selected`
                          : `${remaining} available`}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Accessibility & Companion Assistance Toggle */}
          <div className="bg-[#f4f3f1] rounded-2xl p-5">
            <label className="flex items-start gap-3.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={accessibleSeating}
                onChange={(e) => setAccessibleSeating(e.target.checked)}
                className="mt-1 w-5 h-5 accent-[#006c49] rounded cursor-pointer"
              />
              <div>
                <span className="text-[15px] font-bold text-[#1a1c1b] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[#006c49] text-[20px]">
                    accessible_forward
                  </span>
                  Wheelchair accessible seating / companion assistance needed
                </span>
                <p className="text-[13px] text-[#464555] mt-1 leading-relaxed">
                  Automatically assigns step-free Gate 4 entry, companion pairs,
                  and priority golf-cart shuttle assistance from main parking.
                </p>
              </div>
            </label>
          </div>

          {/* Interactive SVG Amphitheater Seat Map */}
          <div className="bg-[#ffffff] rounded-2xl p-6 shadow-xs border border-[#efeeec]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3525cd]">
                  Spatial Seating Layout
                </span>
                <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                  Interactive Venue Map
                </h3>
              </div>
              <div className="flex items-center gap-3 text-[12px] font-medium text-[#464555]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#006c49]" />
                  Live Available
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c7c4d8]" />
                  Reserved / Wing
                </span>
              </div>
            </div>

            <div className="bg-[#f4f3f1] rounded-2xl p-5 flex flex-col items-center">
              <div className="w-48 h-8 rounded-b-xl bg-[#3525cd] text-white flex items-center justify-center text-[11px] font-bold tracking-widest mb-4">
                STAGE · ACOUSTIC SHELL
              </div>

              <svg
                viewBox="0 0 520 225"
                className="w-full max-w-[480px] h-auto select-none"
                fill="none"
              >
                {/* VIP Front Zone */}
                <path
                  d="M190 18 C230 8, 290 8, 330 18 L345 54 C295 44, 225 44, 175 54 Z"
                  fill={(cart[tier2.id] || 0) > 0 ? '#1d118a' : '#3525cd'}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                  onClick={() => selectMapZone(tier2.id, tier2.name)}
                />
                <text
                  x="260"
                  y="38"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="700"
                  className="pointer-events-none"
                >
                  {tier2.code} FRONT (${tier2.price})
                </text>

                {/* Mid Pavilion Zone */}
                <path
                  d="M145 66 C220 48, 300 48, 375 66 L395 114 C305 94, 215 94, 125 114 Z"
                  fill={(cart[tier1.id] || 0) > 0 ? '#3525cd' : '#4f46e5'}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                  onClick={() => selectMapZone(tier1.id, tier1.name)}
                />
                <text
                  x="260"
                  y="92"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="700"
                  className="pointer-events-none"
                >
                  {tier1.sectionLabel.toUpperCase()} (${tier1.price})
                </text>

                {/* Side Wings */}
                <path
                  d="M90 126 C140 113, 195 104, 255 104 L255 138 C200 138, 150 146, 105 158 Z"
                  fill="#c7c4d8"
                />
                <path
                  d="M430 126 C380 113, 325 104, 265 104 L265 138 C320 138, 370 146, 415 158 Z"
                  fill="#c7c4d8"
                />
                <text
                  x="180"
                  y="130"
                  textAnchor="middle"
                  fill="#464555"
                  fontSize="10"
                  fontWeight="600"
                >
                  ADA / WING L
                </text>
                <text
                  x="340"
                  y="130"
                  textAnchor="middle"
                  fill="#464555"
                  fontSize="10"
                  fontWeight="600"
                >
                  ADA / WING R
                </text>

                {/* Outer Lawn / GA Zone */}
                <path
                  d="M60 168 C180 133, 340 133, 460 168 L480 216 C340 176, 180 176, 40 216 Z"
                  fill={(cart[tier0.id] || 0) > 0 ? '#4edea3' : '#6cf8bb'}
                  className="cursor-pointer transition-opacity hover:opacity-85"
                  onClick={() => selectMapZone(tier0.id, tier0.name)}
                />
                <text
                  x="260"
                  y="194"
                  textAnchor="middle"
                  fill="#002113"
                  fontSize="12"
                  fontWeight="700"
                  className="pointer-events-none"
                >
                  {tier0.sectionLabel.toUpperCase()} (${tier0.price})
                </text>
              </svg>

              <p className="text-[12px] text-[#464555] mt-3">
                Click any colored seating zone above to add 2 tickets directly.
              </p>
            </div>
          </div>

          {/* Lineup & Program Details */}
          <div className="bg-[#ffffff] rounded-2xl p-6 shadow-xs border border-[#efeeec]">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3525cd]">
                  Program &amp; Performers
                </span>
                <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                  Featured Lineup
                </h3>
              </div>
              <span className="text-[12px] font-semibold text-[#464555]">
                {selectedEvent.performanceTime}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {selectedEvent.lineup.map((person) => (
                <div
                  key={person.name}
                  className="bg-[#f4f3f1] p-3.5 rounded-xl flex items-center gap-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#e2dfff] text-[#3525cd] font-bold text-[14px] flex items-center justify-center shrink-0">
                    {person.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-[#1a1c1b] truncate">
                      {person.name}
                    </div>
                    <div className="text-[12px] text-[#464555] truncate">
                      {person.role}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Mandatory Face Pass & Anti-Scalp Assurance */}
          <div className="bg-[#efeeec] rounded-2xl p-6 flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#6cf8bb] text-[#005236] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">face</span>
            </div>
            <div>
              <h3 className="text-[17px] font-bold text-[#1a1c1b]">
                {selectedEvent.facePassMandatory
                  ? 'Mandatory Face Pass Turnstile Admission'
                  : 'Optional Express Face Pass Ready'}
              </h3>
              <p className="text-[14px] text-[#464555] mt-1 leading-relaxed">
                Your face hash stays locally inside your device hardware
                enclave—photos are never uploaded to any server or blockchain.
                Resale markups are strictly locked at +
                {selectedEvent.resaleCapPercent}% max.
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Sticky Order Summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
          <div className="bg-[#ffffff] rounded-2xl p-6 shadow-[0_12px_32px_rgba(40,35,30,0.07)] border border-[#efeeec]">
            <div className="flex items-center justify-between pb-4 border-b border-[#efeeec]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3525cd]">
                  Your Selection
                </span>
                <h3 className="text-[22px] font-bold text-[#1a1c1b]">
                  Order Summary
                </h3>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#6ffbbe]/60 flex items-center justify-center text-[#002113]">
                <span className="material-symbols-outlined text-[21px]">
                  confirmation_number
                </span>
              </div>
            </div>

            <div className="py-5 space-y-3.5">
              {summary.rows.length === 0 ? (
                <p className="text-[14px] text-[#777587] py-3">
                  No tickets selected yet. Use the + buttons on the left to add
                  passes.
                </p>
              ) : (
                summary.rows.map(({ tier, qty, lineTotal }) => (
                  <div
                    key={tier.id}
                    className="flex items-start justify-between gap-2"
                  >
                    <div>
                      <span className="text-[15px] font-bold text-[#1a1c1b]">
                        {qty}× {tier.name}
                      </span>
                      <span className="text-[12px] text-[#464555] block">
                        {tier.sectionLabel}
                      </span>
                    </div>
                    <span className="text-[15px] font-bold text-[#1a1c1b] tabular-nums">
                      ${lineTotal.toFixed(2)}
                    </span>
                  </div>
                ))
              )}

              {accessibleSeating && (
                <div className="text-[12px] font-semibold text-[#006c49] flex items-center gap-1.5 bg-[#6cf8bb]/25 px-3 py-2 rounded-lg">
                  <span className="material-symbols-outlined text-[16px]">
                    accessible_forward
                  </span>
                  Step-free Gate 4 &amp; companion escort flagged
                </div>
              )}

              <div className="pt-3 border-t border-dashed border-[#e3e2e0] flex items-start justify-between text-[#464555]">
                <div>
                  <span className="text-[14px] font-medium block">
                    Transparent Verification Fee
                  </span>
                  <span className="text-[12px] text-[#777587]">
                    Covers Polygon mint subsidy &amp; gate staff
                  </span>
                </div>
                <span className="text-[14px] font-bold text-[#1a1c1b] tabular-nums">
                  ${summary.serviceFee.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="bg-[#f4f3f1] rounded-xl p-4 mb-5 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#464555]">
                  Total Due (Fiat USD)
                </span>
                <div className="text-[30px] font-extrabold text-[#3525cd] tabular-nums">
                  ${summary.total.toFixed(2)}
                </div>
              </div>
              <span className="text-[12px] font-bold text-[#006c49]">
                No Hidden Fees
              </span>
            </div>

            <button
              type="button"
              onClick={handleContinueCheckout}
              className="w-full h-14 rounded-full bg-[#4f46e5] hover:bg-[#3525cd] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(79,70,229,0.25)] active:scale-[0.98] transition-all"
            >
              <span>
                {user.signedIn
                  ? 'Continue to Safe Fiat Checkout'
                  : 'Sign In to Buy Tickets'}
              </span>
              <span className="material-symbols-outlined text-[20px]">
                {user.signedIn ? 'arrow_forward' : 'login'}
              </span>
            </button>
            {!user.signedIn && (
              <p className="text-[12px] text-[#464555] text-center mt-2">
                An account sign-in is required to reserve and purchase fair-value tickets.
              </p>
            )}

            <div className="mt-4 space-y-2 text-[13px] text-[#464555]">
              <div className="flex items-center gap-2 text-[#006c49] font-semibold">
                <span className="material-symbols-outlined text-[18px]">
                  verified
                </span>
                <span>100% Refundable up to 48 hours before event</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">
                  autorenew
                </span>
                <span>Free $0.00 pass transfer to friends anytime</span>
              </div>
            </div>
          </div>

          <div className="bg-[#ffffff] rounded-2xl p-4 border border-[#efeeec] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#6cf8bb]/40 text-[#006c49] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">
                  ring_volume
                </span>
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#1a1c1b]">
                  Need help ordering?
                </p>
                <p className="text-[12px] text-[#464555]">
                  Community concierges are on call
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                pushToast(
                  'Concierge Support',
                  'Call 1-800-TIX-CARE anytime for guided seat booking.',
                  'info'
                )
              }
              className="px-3.5 py-2 rounded-full bg-[#f4f3f1] text-[#3525cd] text-[13px] font-bold hover:bg-[#e9e8e6] transition-colors shrink-0"
            >
              1-800-TIX-CARE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
