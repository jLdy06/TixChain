import React, { useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { EventCategory, EventItem } from '../types/tixchain';
import { EventArtwork } from './EventArtwork';

const CATEGORIES: Array<{ label: EventCategory; icon: string }> = [
  { label: 'All', icon: 'apps' },
  { label: 'Music & Concerts', icon: 'music_note' },
  { label: 'Family & Kids', icon: 'family_restroom' },
  { label: 'Theater & Arts', icon: 'theater_comedy' },
  { label: 'Sports & Games', icon: 'sports_soccer' },
  { label: 'Festivals & Tech', icon: 'festival' },
];

export const ExploreEventsView: React.FC = () => {
  const { events, selectEvent, toggleLargePrint, largePrint, pushToast } =
    useTixChain();

  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('All Cities');
  const [category, setCategory] = useState<EventCategory>('All');
  const [facePassOnly, setFacePassOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'availability'>(
    'featured'
  );
  const [showProtectionModal, setShowProtectionModal] = useState(false);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(events.map((e) => e.city)));
    return ['All Cities', ...unique];
  }, [events]);

  const featuredEvent = useMemo(
    () => events.find((e) => e.featured) || events[0],
    [events]
  );

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = events.filter((ev) => {
      if (category !== 'All' && ev.category !== category) return false;
      if (cityFilter !== 'All Cities' && ev.city !== cityFilter) return false;
      if (facePassOnly && !ev.facePassMandatory) return false;
      if (q) {
        const hay = `${ev.title} ${ev.venue} ${ev.city} ${ev.category} ${ev.conductorOrHeadliner}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort(
        (a, b) =>
          Math.min(...a.tiers.map((t) => t.price)) -
          Math.min(...b.tiers.map((t) => t.price))
      );
    }
    if (sortBy === 'availability') {
      return [...list].sort(
        (a, b) =>
          b.totalCapacity - b.totalIssued - (a.totalCapacity - a.totalIssued)
      );
    }
    return list;
  }, [events, category, cityFilter, facePassOnly, query, sortBy]);

  const lowestPrice = (ev: EventItem) =>
    ev.tiers.length > 0 ? Math.min(...ev.tiers.map((t) => t.price)) : 0;

  return (
    <div className="flex flex-col w-full">
      {/* Hero & Search Section */}
      <section className="w-full relative overflow-hidden pt-10 pb-12">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#e2dfff]/55 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 -right-24 w-96 h-96 bg-[#6ffbbe]/35 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-[1280px] mx-auto px-6 relative z-10">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#006c49]">
              <span className="material-symbols-outlined text-[18px]">
                verified_user
              </span>
              <span>100% Official Face-Value Tickets · Resale Capped at +10%</span>
            </div>
            <h1 className="text-[34px] sm:text-[44px] leading-[1.12] tracking-tight font-extrabold text-[#1a1c1b]">
              Live Experiences Made Safe, Fair &amp; Simple for Everyone.
            </h1>
            <p className="text-[17px] sm:text-[19px] text-[#464555] leading-relaxed">
              Pay easily with Card, QRIS, or Direct Debit. No scalper markups,
              no hidden gas fees, and effortless 1-second Face Pass entry at the
              gate.
            </p>
          </div>

          {/* Search Pod */}
          <div className="mt-8 max-w-5xl mx-auto bg-[#ffffff] p-4 sm:p-5 rounded-2xl shadow-[0_14px_38px_rgba(40,35,30,0.08)] border border-[#efeeec]">
            <form
              onSubmit={(e) => e.preventDefault()}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
            >
              <div className="md:col-span-5 flex items-center gap-3 px-4 bg-[#f4f3f1] rounded-xl h-14 focus-within:bg-[#ffffff] focus-within:ring-2 focus-within:ring-[#3525cd] transition-all">
                <span className="material-symbols-outlined text-[#3525cd] text-[22px]">
                  search
                </span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Artist, symphony, stadium, or venue..."
                  aria-label="Search events"
                  className="bg-transparent w-full text-[15px] text-[#1a1c1b] placeholder:text-[#777587] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-[#777587] hover:text-[#1a1c1b]"
                    aria-label="Clear search"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      close
                    </span>
                  </button>
                )}
              </div>

              <div className="md:col-span-3 flex items-center gap-2.5 px-4 bg-[#f4f3f1] rounded-xl h-14">
                <span className="material-symbols-outlined text-[#006c49] text-[20px]">
                  location_on
                </span>
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  aria-label="Filter by city"
                  className="bg-transparent w-full text-[14px] font-semibold text-[#1a1c1b] focus:outline-none cursor-pointer"
                >
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex items-center gap-2 px-3 bg-[#f4f3f1] rounded-xl h-14">
                <label className="flex items-center gap-2 cursor-pointer select-none w-full justify-center text-[13px] font-semibold text-[#1a1c1b]">
                  <input
                    type="checkbox"
                    checked={facePassOnly}
                    onChange={(e) => setFacePassOnly(e.target.checked)}
                    className="w-4 h-4 accent-[#006c49] rounded"
                  />
                  <span>Face Pass</span>
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('curated-events-grid');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="md:col-span-2 h-14 px-5 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">
                  explore
                </span>
                <span>Find Shows</span>
              </button>
            </form>

            {/* Interactive Category Filter Row */}
            <div className="mt-4 pt-3.5 border-t border-[#efeeec] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {CATEGORIES.map((cat) => {
                  const active = category === cat.label;
                  return (
                    <button
                      key={cat.label}
                      type="button"
                      onClick={() => setCategory(cat.label)}
                      className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold shrink-0 transition-colors ${
                        active
                          ? 'bg-[#e2dfff] text-[#0f0069]'
                          : 'bg-[#f4f3f1] text-[#464555] hover:bg-[#e9e8e6] hover:text-[#1a1c1b]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        {cat.icon}
                      </span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowProtectionModal(true)}
                className="text-[13px] font-semibold text-[#3525cd] hover:underline flex items-center gap-1 shrink-0"
              >
                <span className="material-symbols-outlined text-[17px]">
                  shield
                </span>
                How TixChain Protects You
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Event Spotlight */}
      {featuredEvent && (
        <section className="w-full py-4">
          <div className="max-w-[1280px] mx-auto px-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#006c49] text-[24px]">
                  grade
                </span>
                <h2 className="text-[22px] font-bold text-[#1a1c1b]">
                  Featured Event Spotlight
                </h2>
              </div>
              <span className="text-[13px] font-semibold text-[#006c49] tabular-nums">
                {featuredEvent.totalCapacity - featuredEvent.totalIssued} seats
                remaining · Official Face Value
              </span>
            </div>

            <div className="bg-[#ffffff] rounded-2xl shadow-[0_8px_30px_rgba(40,35,30,0.06)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-[#efeeec]">
              <div className="lg:col-span-5 relative min-h-[280px]">
                <EventArtwork event={featuredEvent} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent lg:hidden" />
              </div>

              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="text-[13px] font-bold text-[#006c49] flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-[17px]">
                      verified
                    </span>
                    <span>
                      Official Organizer Rate · Resale Capped at +
                      {featuredEvent.resaleCapPercent}% · Mandatory Face Pass
                    </span>
                  </div>
                  <h3 className="text-[28px] sm:text-[32px] font-extrabold text-[#1a1c1b] leading-tight">
                    {featuredEvent.title}
                  </h3>
                  <p className="text-[16px] text-[#464555] mt-2 leading-relaxed">
                    {featuredEvent.subtitle}
                  </p>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#f4f3f1] p-3.5 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#ffffff] flex items-center justify-center text-[#3525cd] shrink-0 shadow-xs">
                        <span className="material-symbols-outlined text-[20px]">
                          calendar_today
                        </span>
                      </div>
                      <div>
                        <span className="text-[12px] text-[#464555] block">
                          Date &amp; Time
                        </span>
                        <span className="text-[14px] font-bold text-[#1a1c1b]">
                          {featuredEvent.dateLabel}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#ffffff] flex items-center justify-center text-[#006c49] shrink-0 shadow-xs">
                        <span className="material-symbols-outlined text-[20px]">
                          location_on
                        </span>
                      </div>
                      <div>
                        <span className="text-[12px] text-[#464555] block">
                          Venue
                        </span>
                        <span className="text-[14px] font-bold text-[#1a1c1b]">
                          {featuredEvent.venue} · {featuredEvent.city}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#efeeec] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[12px] font-semibold text-[#464555] block">
                      Starting Standard Admission
                    </span>
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-[30px] font-extrabold text-[#1a1c1b] tabular-nums">
                        ${lowestPrice(featuredEvent)}
                      </span>
                      <span className="text-[13px] font-semibold text-[#006c49]">
                        Zero Hidden Surcharges
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => selectEvent(featuredEvent.id, true)}
                    className="h-13 px-7 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all"
                  >
                    <span>View Tickets &amp; Seats</span>
                    <span className="material-symbols-outlined text-[20px]">
                      arrow_forward
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Curated Events Grid */}
      <section id="curated-events-grid" className="w-full py-12">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-[#3525cd]">
                Official Primary Releases
              </span>
              <h2 className="text-[28px] font-extrabold text-[#1a1c1b] mt-0.5">
                Upcoming Verified Events ({filteredEvents.length})
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <label className="text-[13px] font-semibold text-[#464555]">
                Sort by:
              </label>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as 'featured' | 'price-asc' | 'availability'
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-[#ffffff] border border-[#e3e2e0] text-[13px] font-semibold text-[#1a1c1b] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
              >
                <option value="featured">Recommended</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="availability">Most Seats Left</option>
              </select>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="bg-[#ffffff] rounded-2xl p-12 text-center border border-[#efeeec]">
              <span className="material-symbols-outlined text-[42px] text-[#777587]">
                event_busy
              </span>
              <h3 className="text-[20px] font-bold text-[#1a1c1b] mt-2">
                No matching events found
              </h3>
              <p className="text-[15px] text-[#464555] mt-1">
                Try clearing your city or category filter to view all verified
                shows.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCityFilter('All Cities');
                  setCategory('All');
                  setFacePassOnly(false);
                }}
                className="mt-4 px-5 py-2.5 rounded-full bg-[#e2dfff] text-[#0f0069] font-bold text-[14px]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((ev) => {
                const pct = Math.min(
                  100,
                  Math.round((ev.totalIssued / Math.max(1, ev.totalCapacity)) * 100)
                );
                const minPrice = lowestPrice(ev);

                return (
                  <article
                    key={ev.id}
                    className="bg-[#ffffff] rounded-2xl shadow-[0_4px_18px_rgba(40,35,30,0.05)] hover:shadow-[0_12px_30px_rgba(40,35,30,0.09)] transition-all duration-300 flex flex-col overflow-hidden border border-[#efeeec] group"
                  >
                    <div className="relative h-52 w-full overflow-hidden bg-[#efeeec]">
                      <EventArtwork
                        event={ev}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[12px] font-semibold">
                          <span className="text-[#3525cd]">{ev.dateLabel}</span>
                          <span className="text-[#006c49]">
                            {ev.status} · +{ev.resaleCapPercent}% Cap
                          </span>
                        </div>
                        <h3 className="text-[19px] font-bold text-[#1a1c1b] mt-1.5 leading-snug line-clamp-2">
                          {ev.title}
                        </h3>
                        <p className="text-[14px] text-[#464555] mt-1 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[17px] text-[#777587] shrink-0">
                            location_on
                          </span>
                          <span className="truncate">
                            {ev.venue} · {ev.city}
                          </span>
                        </p>

                        {/* Capacity Bar */}
                        <div className="mt-3.5">
                          <div className="flex justify-between text-[12px] text-[#464555] mb-1 tabular-nums">
                            <span>{pct}% allocated</span>
                            <span>
                              {ev.totalCapacity - ev.totalIssued} left
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-[#efeeec] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#006c49]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#f4f3f1] flex items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-semibold text-[#777587] block">
                            Face Value From
                          </span>
                          <span className="text-[22px] font-extrabold text-[#1a1c1b] tabular-nums">
                            ${minPrice}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => selectEvent(ev.id, true)}
                          className="h-11 px-5 rounded-full bg-[#e2dfff] text-[#0f0069] hover:bg-[#3525cd] hover:text-white font-bold text-[14px] flex items-center gap-1.5 transition-colors"
                        >
                          <span>Choose Seats</span>
                          <span className="material-symbols-outlined text-[18px]">
                            arrow_forward
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Peace of Mind & Human Support Section */}
      <section className="w-full bg-[#f4f3f1] py-14">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="max-w-2xl mx-auto text-center mb-10">
            <span className="text-[12px] font-bold uppercase tracking-wider text-[#006c49]">
              Peace of Mind Guarantee
            </span>
            <h2 className="text-[28px] sm:text-[32px] font-extrabold text-[#1a1c1b] mt-1">
              Why Fans &amp; Families Trust TixChain
            </h2>
            <p className="text-[16px] text-[#464555] mt-2">
              Cryptographic proof operates silently behind regular fiat payments
              to stop bots and fake screenshots.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#ffffff] p-7 rounded-2xl shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#6ffbbe] text-[#002113] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[26px]">
                  verified
                </span>
              </div>
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Always Real Tickets
              </h3>
              <p className="text-[14px] text-[#464555] leading-relaxed">
                Every pass is anchored on Polygon L2 so counterfeit PDFs and
                reused screenshots cannot clear venue turnstiles.
              </p>
            </div>

            <div className="bg-[#ffffff] p-7 rounded-2xl shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#e2dfff] text-[#0f0069] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[26px]">
                  price_check
                </span>
              </div>
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                Capped +10% Resale
              </h3>
              <p className="text-[14px] text-[#464555] leading-relaxed">
                Plans change? Transfer to friends for free ($0.00) or relist
                strictly within the +10% smart contract ceiling.
              </p>
            </div>

            <div className="bg-[#ffffff] p-7 rounded-2xl shadow-sm space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#6cf8bb] text-[#00714d] flex items-center justify-center">
                <span className="material-symbols-outlined material-symbols-filled text-[26px]">
                  face
                </span>
              </div>
              <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                1-Second Face Pass
              </h3>
              <p className="text-[14px] text-[#464555] leading-relaxed">
                Your biometric hash stays encrypted inside your device enclave.
                Walk right through turnstiles or use offline rotating QR.
              </p>
            </div>
          </div>

          {/* Human Support Card */}
          <div className="mt-8 bg-[#ffffff] p-6 sm:p-7 rounded-2xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-[#6ffbbe] text-[#002113] flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]">
                  support_agent
                </span>
              </div>
              <div>
                <span className="text-[12px] font-bold text-[#006c49]">
                  Senior &amp; First-Timer Assistance
                </span>
                <h4 className="text-[19px] font-bold text-[#1a1c1b] mt-0.5">
                  Prefer a friendly human voice to help choose seats?
                </h4>
                <p className="text-[14px] text-[#464555] mt-1 max-w-xl">
                  Our community concierges answer 24/7 to help with accessible
                  companion seating, large-print tickets, or phone bookings.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  pushToast(
                    'Concierge Hotline Ready',
                    'Dial 1-800-TIX-CARE anytime for live human assistance.',
                    'info'
                  )
                }
                className="h-12 px-5 rounded-full bg-[#006c49] hover:bg-[#00714d] text-white font-bold text-[14px] flex items-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]">
                  call
                </span>
                <span>1-800-TIX-CARE</span>
              </button>
              <button
                type="button"
                onClick={toggleLargePrint}
                className="h-12 px-5 rounded-full bg-[#e9e8e6] hover:bg-[#e3e2e0] text-[#1a1c1b] font-semibold text-[14px] flex items-center gap-2 transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]">
                  menu_book
                </span>
                <span>{largePrint ? 'Standard Print' : 'Large Print Mode'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How TixChain Protects You Modal */}
      {showProtectionModal && (
        <div
          className="fixed inset-0 z-50 bg-[#1a1c1b]/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#ffffff] rounded-3xl max-w-lg w-full p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#e2dfff] text-[#3525cd] flex items-center justify-center">
                  <span className="material-symbols-outlined">shield</span>
                </span>
                <h3 className="text-[20px] font-bold text-[#1a1c1b]">
                  How TixChain Protects Fans
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowProtectionModal(false)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
                aria-label="Close modal"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-3 text-[14px] text-[#464555]">
              <div className="p-3.5 rounded-xl bg-[#f4f3f1]">
                <strong className="text-[#1a1c1b] block">
                  1. Fiat-Only Consumer Payments
                </strong>
                Buy tickets with Visa, Mastercard, Apple Pay, QRIS, or Direct
                Debit. Zero cryptocurrency or gas fees required.
              </div>
              <div className="p-3.5 rounded-xl bg-[#f4f3f1]">
                <strong className="text-[#1a1c1b] block">
                  2. Smart Anti-Scalp Ceiling (+10% Max)
                </strong>
                Smart contracts automatically revert listings priced above the
                organizer cap, returning tickets to genuine fans.
              </div>
              <div className="p-3.5 rounded-xl bg-[#f4f3f1]">
                <strong className="text-[#1a1c1b] block">
                  3. Private Local Face Pass
                </strong>
                Your face geometry becomes a one-way cryptographic hash inside
                your device enclave—never stored on external servers.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowProtectionModal(false)}
              className="w-full h-12 rounded-full bg-[#3525cd] text-white font-bold text-[15px]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
