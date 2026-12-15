import React, { useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { PaymentMethod } from '../types/tixchain';

export const CheckoutView: React.FC = () => {
  const { selectedEvent, cart, user, completeCheckout, setRoute, pushToast } =
    useTixChain();

  const [attendeeName, setAttendeeName] = useState(user.name);
  const [attendeeEmail, setAttendeeEmail] = useState(user.email);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cc');
  const [isProcessing, setIsProcessing] = useState(false);

  const selectedTiers = selectedEvent.tiers.filter(
    (t) => (cart[t.id] || 0) > 0
  );
  const subtotal = selectedTiers.reduce(
    (sum, t) => sum + (cart[t.id] || 0) * t.price,
    0
  );
  const totalTickets = selectedTiers.reduce(
    (sum, t) => sum + (cart[t.id] || 0),
    0
  );

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalTickets === 0) {
      pushToast('No Tickets Selected', 'Select tickets first.', 'warning');
      setRoute('details');
      return;
    }

    setIsProcessing(true);
    const paymentLabel =
      paymentMethod === 'cc'
        ? 'Credit Card'
        : paymentMethod === 'qris'
        ? 'QRIS Instant Pay'
        : 'Bank Virtual Account';

    const minted = await completeCheckout({
      attendeeName: attendeeName.trim() || user.name,
      attendeeEmail: attendeeEmail.trim() || user.email,
      paymentMethod,
      paymentLabel,
    });
    setIsProcessing(false);

    if (minted.length > 0) {
      pushToast(
        'Payment Confirmed & Ticket Issued',
        `${minted.length} digital ticket${minted.length > 1 ? 's' : ''} minted on TixChainTicket.`,
        'success'
      );
      setRoute('my-tickets');
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={() => setRoute('details')}
        className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#464555] hover:text-[#3525cd] cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]">
          arrow_back
        </span>
        Back to Ticket Selection
      </button>

      <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
        Checkout &amp; Payment
      </h1>

      <form
        onSubmit={handleConfirmPayment}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-4">
            <h2 className="text-[17px] font-bold text-[#1a1c1b]">
              Attendee Details
            </h2>
            <div>
              <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={attendeeName}
                onChange={(e) => setAttendeeName(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={attendeeEmail}
                onChange={(e) => setAttendeeEmail(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-4">
            <h2 className="text-[17px] font-bold text-[#1a1c1b]">
              Payment Method (Sandbox Payment Gateway)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'cc' as PaymentMethod, label: 'Credit / Debit Card', icon: 'credit_card' },
                { id: 'qris' as PaymentMethod, label: 'QRIS', icon: 'qr_code_2' },
                { id: 'bank' as PaymentMethod, label: 'Bank VA', icon: 'account_balance' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`p-3.5 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                    paymentMethod === m.id
                      ? 'border-[#3525cd] bg-[#e2dfff]/40 text-[#0f0069]'
                      : 'border-[#e3e2e0] bg-[#faf9f7] text-[#464555]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {m.icon}
                  </span>
                  <span className="text-[13px] font-bold">{m.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[12px] text-[#777587]">
              Payment confirmation automatically mints your ticket on the
              TixChainTicket smart contract and generates your QR ticket.
            </p>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-4">
          <h2 className="text-[17px] font-bold text-[#1a1c1b]">
            Order Summary
          </h2>
          <div className="text-[14px] font-bold text-[#3525cd]">
            {selectedEvent.title}
          </div>
          <div className="text-[13px] text-[#464555]">
            {selectedEvent.dateLabel} · {selectedEvent.venue}
          </div>

          <div className="pt-3 border-t border-[#efeeec] space-y-2 text-[14px]">
            {selectedTiers.map((t) => {
              const q = cart[t.id] || 0;
              return (
                <div key={t.id} className="flex justify-between text-[#464555]">
                  <span>
                    {t.name} × {q}
                  </span>
                  <span className="font-bold text-[#1a1c1b] tabular-nums">
                    ${(q * t.price).toFixed(2)}
                  </span>
                </div>
              );
            })}
            <div className="pt-3 border-t border-[#efeeec] flex justify-between text-[16px] font-extrabold text-[#1a1c1b]">
              <span>Total</span>
              <span className="tabular-nums">${subtotal.toFixed(2)} USD</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isProcessing || totalTickets === 0}
            className="w-full h-12 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] disabled:opacity-50 text-white font-bold text-[15px] cursor-pointer"
          >
            {isProcessing ? 'Confirming & Minting Ticket...' : 'Confirm & Pay'}
          </button>
        </aside>
      </form>
    </div>
  );
};
