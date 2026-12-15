import React, { useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { EventCategory } from '../types/tixchain';
import { EventArtwork } from './TicketMedia';

const CATEGORIES: EventCategory[] = [
  'All',
  'Music & Concerts',
  'Festivals & Tech',
  'Sports & Games',
  'Theater & Arts',
  'Family & Kids',
];

export const ExploreEventsView: React.FC = () => {
  const { publishedEvents, selectEvent } = useTixChain();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<EventCategory>('All');

  const filteredEvents = useMemo(() => {
    return publishedEvents.filter((ev) => {
      const matchesCat =
        selectedCategory === 'All' || ev.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ev.title.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [publishedEvents, selectedCategory, searchQuery]);

  const featuredEvent = publishedEvents[0];

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-10">
      {/* Compact Featured Banner */}
      {featuredEvent && (
        <section className="rounded-2xl bg-[#ffffff] border border-[#e3e2e0] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-6 p-7 sm:p-9 flex flex-col justify-center space-y-4">
            <div className="text-[12px] font-bold uppercase tracking-wider text-[#3525cd]">
              Featured Event · {featuredEvent.category}
            </div>
            <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-[#1a1c1b] leading-tight">
              {featuredEvent.title}
            </h1>
            <p className="text-[15px] text-[#464555] leading-relaxed">
              {featuredEvent.subtitle}
            </p>
            <div className="text-[14px] text-[#464555] font-medium">
              {featuredEvent.dateLabel} · {featuredEvent.venue},{' '}
              {featuredEvent.city}
            </div>
            <div className="pt-2 flex items-center gap-4">
              <button
                type="button"
                onClick={() => selectEvent(featuredEvent.id, true)}
                className="px-6 py-3 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[14px] cursor-pointer"
              >
                View Event &amp; Buy Tickets
              </button>
              <span className="text-[14px] font-bold text-[#1a1c1b] tabular-nums">
                From ${Math.min(...featuredEvent.tiers.map((t) => t.price))} USD
              </span>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[340px]">
            <EventArtwork
              event={featuredEvent}
              className="w-full h-full object-cover"
            />
          </div>
        </section>
      )}

      {/* Search & Category Filter */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-[22px] font-extrabold text-[#1a1c1b]">
            Upcoming Events ({filteredEvents.length})
          </h2>
          <div className="relative w-full md:w-80">
            <span className="material-symbols-outlined absolute left-3.5 top-2.5 text-[#777587] text-[20px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search event, venue, or city..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#ffffff] border border-[#e3e2e0] text-[14px] focus:border-[#3525cd] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-semibold cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#3525cd] text-white'
                  : 'bg-[#ffffff] border border-[#e3e2e0] text-[#464555] hover:border-[#3525cd]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Event Grid */}
      {filteredEvents.length === 0 ? (
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-12 text-center space-y-2">
          <p className="text-[16px] font-bold text-[#1a1c1b]">
            No events match your search
          </p>
          <p className="text-[14px] text-[#464555]">
            Try clearing your search keyword or selecting All categories.
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((ev) => {
            const minPrice = Math.min(...ev.tiers.map((t) => t.price));
            const remaining = Math.max(0, ev.totalCapacity - ev.totalIssued);
            return (
              <article
                key={ev.id}
                onClick={() => selectEvent(ev.id, true)}
                className="bg-[#ffffff] border border-[#e3e2e0] hover:border-[#3525cd] rounded-2xl overflow-hidden flex flex-col cursor-pointer transition-colors"
              >
                <div className="h-44 overflow-hidden">
                  <EventArtwork
                    event={ev}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-[12px] font-semibold text-[#3525cd]">
                      {ev.category}
                    </div>
                    <h3 className="text-[17px] font-bold text-[#1a1c1b] leading-snug">
                      {ev.title}
                    </h3>
                    <div className="text-[13px] text-[#464555]">
                      {ev.dateLabel}
                    </div>
                    <div className="text-[13px] text-[#777587]">
                      {ev.venue} · {ev.city}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#efeeec] flex items-center justify-between">
                    <div>
                      <div className="text-[15px] font-extrabold text-[#1a1c1b] tabular-nums">
                        ${minPrice} USD
                      </div>
                      <div className="text-[12px] text-[#777587] tabular-nums">
                        {remaining.toLocaleString()} left
                      </div>
                    </div>
                    <span className="px-3.5 py-2 rounded-lg bg-[#efeeec] text-[#1a1c1b] text-[13px] font-bold">
                      Select Ticket
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
};
