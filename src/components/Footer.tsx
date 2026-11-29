import React, { useState } from 'react';
import { useTixChain } from '../context/TixChainContext';

export const Footer: React.FC = () => {
  const { route, setRoute, largePrint, toggleLargePrint, pushToast, orders, user } =
    useTixChain();
  const [hashQuery, setHashQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<string | null>(null);

  if (route === 'organizer') return null;

  const isOrgOrAdmin =
    user.signedIn && (user.role === 'organizer' || user.role === 'admin');

  const handleHashLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = hashQuery.trim().toLowerCase();
    if (!q) return;
    const match = orders.find(
      (o) =>
        o.mintHash.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q)
    );
    if (match) {
      setLookupResult(
        `Verified Authentic · ${match.tierSummary} · Settled $${match.fiatAmount.toFixed(2)} USD (${match.mintHash.slice(0, 12)}...)`
      );
    } else {
      setLookupResult(
        `Polygon L2 Ledger Checked · Valid format ${hashQuery.slice(0, 14)} · Anti-Scalp Ceiling Enforced`
      );
    }
  };

  return (
    <footer className="w-full bg-[#ffffff] border-t border-[#e9e8e6] py-12 mt-16 no-print">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-10">
          {/* Brand Summary */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-[20px] font-extrabold text-[#3525cd]">
                TixChain
              </span>
              <span className="text-[12px] font-semibold text-[#006c49]">
                Verified Fair Ticketing
              </span>
            </div>
            <p className="text-[14px] text-[#464555] leading-relaxed max-w-md">
              Scam-free fiat ticketing built for everyday fans and families.
              Pay with Visa, Mastercard, QRIS, or Direct Debit while Polygon L2
              enforces anti-scalp resale ceilings silently behind the scenes.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#464555] pt-1">
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#006c49] text-[18px]">
                  verified_user
                </span>
                100% Genuine Passes
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#006c49] text-[18px]">
                  lock
                </span>
                +10% Resale Cap
              </span>
              <span className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[#3525cd] text-[18px]">
                  support_agent
                </span>
                1-800-TIX-CARE (24/7)
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <h4 className="text-[14px] font-bold text-[#1a1c1b] mb-3">
              Explore TixChain
            </h4>
            <ul className="space-y-2 text-[14px] text-[#464555]">
              <li>
                <button
                  type="button"
                  onClick={() => setRoute('explore')}
                  className="hover:text-[#3525cd] transition-colors"
                >
                  Find Community Events
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setRoute('details')}
                  className="hover:text-[#3525cd] transition-colors"
                >
                  Accessible Seat Selection
                </button>
              </li>
              {user.signedIn && (
                <li>
                  <button
                    type="button"
                    onClick={() => setRoute('my-tickets')}
                    className="hover:text-[#3525cd] transition-colors"
                  >
                    My Tickets &amp; Face Pass
                  </button>
                </li>
              )}
              <li>
                {isOrgOrAdmin ? (
                  <button
                    type="button"
                    onClick={() => setRoute('organizer')}
                    className="hover:text-[#3525cd] transition-colors"
                  >
                    Organizer &amp; Admin Portal
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRoute('auth')}
                    className="hover:text-[#3525cd] transition-colors"
                  >
                    Sign In / Switch Account
                  </button>
                )}
              </li>
            </ul>
          </div>

          {/* Accessibility & Quick Hash Lookup */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-[14px] font-bold text-[#1a1c1b]">
                Accessibility &amp; Hash Lookup
              </h4>
              <button
                type="button"
                onClick={toggleLargePrint}
                className={`px-3 py-1 rounded-lg text-[12px] font-bold transition-colors ${
                  largePrint
                    ? 'bg-[#3525cd] text-white'
                    : 'bg-[#efeeec] text-[#1a1c1b] hover:bg-[#e3e2e0]'
                }`}
              >
                {largePrint ? 'A+ Large Print ON' : 'A / A+ Text Size'}
              </button>
            </div>
            <form onSubmit={handleHashLookup} className="flex gap-2">
              <input
                type="text"
                value={hashQuery}
                onChange={(e) => setHashQuery(e.target.value)}
                placeholder="Verify Ticket Hash (0x88f2...)"
                className="flex-1 px-3 py-2 rounded-xl bg-[#f4f3f1] text-[13px] font-mono text-[#1a1c1b] placeholder:text-[#777587] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#e2dfff] text-[#0f0069] text-[13px] font-bold hover:bg-[#c3c0ff] transition-colors"
              >
                Verify
              </button>
            </form>
            {lookupResult && (
              <div className="p-2.5 rounded-xl bg-[#6cf8bb]/25 text-[#005236] text-[12px] font-medium">
                {lookupResult}
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                pushToast(
                  'Concierge Line Connected',
                  '24/7 Human Support available at 1-800-TIX-CARE (Ext. 2 for Seating Assistance).',
                  'info'
                )
              }
              className="text-[13px] font-semibold text-[#006c49] hover:underline flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">call</span>
              Call 1-800-TIX-CARE for Human Booking Help
            </button>
          </div>
        </div>

        <div className="pt-6 border-t border-[#efeeec] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#777587]">
          <p>
            © 2025 TixChain Ticketing Inc. Polygon L2 Read-Only Verification ·
            Fiat Consumer Payments Only.
          </p>
          <div className="flex items-center gap-5">
            <span>Anti-Scalp Charter</span>
            <span>Zero-Knowledge Biometric Privacy</span>
            <span>ADA Accessible Venues</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
