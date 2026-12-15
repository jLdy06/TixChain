import React from 'react';
import { useTixChain } from '../context/TixChainContext';
import { EventArtwork } from './TicketMedia';

export const EventDetailsView: React.FC = () => {
  const {
    selectedEvent,
    cart,
    setTierQuantity,
    setExactTierQuantity,
    setRoute,
    pushToast,
  } = useTixChain();

  const subtotal = selectedEvent.tiers.reduce(
    (sum, tier) => sum + (cart[tier.id] || 0) * tier.price,
    0
  );
  const totalTickets = selectedEvent.tiers.reduce(
    (sum, tier) => sum + (cart[tier.id] || 0),
    0
  );

  const handleSelectSingleTier = (tierId: string) => {
    const current = cart[tierId] || 0;
    if (current === 0) {
      setExactTierQuantity(tierId, 1);
    }
  };

  const handleProceed = () => {
    if (totalTickets === 0) {
      pushToast(
        'Select at Least One Ticket',
        'Choose a ticket tier and quantity to continue.',
        'warning'
      );
      return;
    }
    setRoute('checkout');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-8">
      <button
        type="button"
        onClick={() => setRoute('explore')}
        className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#464555] hover:text-[#3525cd] cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]">
          arrow_back
        </span>
        Back to Events
      </button>

      {/* Event Header */}
      <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 h-56 lg:h-auto">
          <EventArtwork
            event={selectedEvent}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-3">
          <div className="text-[12px] font-bold uppercase tracking-wider text-[#3525cd]">
            {selectedEvent.category}
          </div>
          <h1 className="text-[26px] sm:text-[30px] font-extrabold text-[#1a1c1b] leading-tight">
            {selectedEvent.title}
          </h1>
          <p className="text-[15px] text-[#464555] leading-relaxed">
            {selectedEvent.subtitle}
          </p>
          <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px] text-[#464555]">
            <div>
              <strong className="text-[#1a1c1b] block">Date &amp; Doors</strong>
              {selectedEvent.dateLabel} · Doors {selectedEvent.doorsTime}
            </div>
            <div>
              <strong className="text-[#1a1c1b] block">Venue</strong>
              {selectedEvent.venue} · {selectedEvent.city}
            </div>
          </div>
        </div>
      </div>

      {/* Ticket Selection + Order Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-[20px] font-extrabold text-[#1a1c1b]">
            Select Ticket Tier &amp; Quantity
          </h2>
          <div className="space-y-3">
            {selectedEvent.tiers.map((tier) => {
              const qty = cart[tier.id] || 0;
              const remaining = Math.max(0, tier.cap - tier.sold);
              return (
                <div
                  key={tier.id}
                  onClick={() => handleSelectSingleTier(tier.id)}
                  className={`p-5 rounded-2xl bg-[#ffffff] border transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    qty > 0
                      ? 'border-[#3525cd] ring-1 ring-[#3525cd]'
                      : 'border-[#e3e2e0] hover:border-[#c7c4d8]'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[16px] font-bold text-[#1a1c1b]">
                        {tier.name}
                      </span>
                      {tier.popular && (
                        <span className="text-[12px] font-bold text-[#3525cd]">
                          · Popular
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] text-[#464555]">
                      {tier.description}
                    </p>
                    <div className="text-[12px] text-[#777587] tabular-nums">
                      {tier.sectionLabel} · {remaining} available
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between sm:justify-end gap-4 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-[18px] font-extrabold text-[#1a1c1b] tabular-nums">
                      ${tier.price}
                    </div>
                    <div className="flex items-center gap-2 bg-[#f4f3f1] rounded-xl p-1 border border-[#e3e2e0]">
                      <button
                        type="button"
                        onClick={() => setTierQuantity(tier.id, -1)}
                        disabled={qty === 0}
                        className="w-8 h-8 rounded-lg bg-[#ffffff] text-[#1a1c1b] font-bold disabled:opacity-40 cursor-pointer"
                        aria-label={`Decrease ${tier.name}`}
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-[14px] font-bold tabular-nums">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTierQuantity(tier.id, 1)}
                        disabled={qty >= 6 || qty >= remaining}
                        className="w-8 h-8 rounded-lg bg-[#ffffff] text-[#1a1c1b] font-bold disabled:opacity-40 cursor-pointer"
                        aria-label={`Increase ${tier.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5 bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <h3 className="text-[18px] font-extrabold text-[#1a1c1b]">
            Order Summary
          </h3>
          {totalTickets === 0 ? (
            <p className="text-[14px] text-[#777587]">
              Select a ticket tier to see your total.
            </p>
          ) : (
            <div className="space-y-2.5 text-[14px]">
              {selectedEvent.tiers
                .filter((t) => (cart[t.id] || 0) > 0)
                .map((t) => {
                  const q = cart[t.id] || 0;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between text-[#464555]"
                    >
                      <span>
                        {t.name} × {q}
                      </span>
                      <span className="font-bold text-[#1a1c1b] tabular-nums">
                        ${(q * t.price).toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              <div className="pt-3 border-t border-[#efeeec] flex items-center justify-between text-[16px] font-extrabold text-[#1a1c1b]">
                <span>Total ({totalTickets} ticket{totalTickets > 1 ? 's' : ''})</span>
                <span className="tabular-nums">${subtotal.toFixed(2)} USD</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleProceed}
            disabled={totalTickets === 0}
            className="w-full h-12 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] disabled:opacity-50 text-white font-bold text-[15px] cursor-pointer"
          >
            Continue to Checkout
          </button>
        </aside>
      </div>
    </div>
  );
};
