import React, { useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { EventItem, TicketTier } from '../types/tixchain';

export const OrganizerPortalView: React.FC = () => {
  const {
    events,
    selectedEvent,
    selectEvent,
    allPasses,
    orders,
    createNewEvent,
    toggleEventPublish,
    updateEventTier,
    addEventTier,
    pushToast,
  } = useTixChain();

  const [activeTab, setActiveTab] = useState<'overview' | 'tiers' | 'sales'>(
    'overview'
  );
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTier, setEditingTier] = useState<TicketTier | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editCap, setEditCap] = useState('');

  const [showAddTier, setShowAddTier] = useState(false);
  const [newTierName, setNewTierName] = useState('');
  const [newTierPrice, setNewTierPrice] = useState('65');
  const [newTierCap, setNewTierCap] = useState('200');

  // Create Event Form State
  const [evTitle, setEvTitle] = useState('');
  const [evSubtitle, setEvSubtitle] = useState('');
  const [evVenue, setEvVenue] = useState('');
  const [evCity, setEvCity] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evCategory, setEvCategory] =
    useState<EventItem['category']>('Music & Concerts');
  const [evTierName, setEvTierName] = useState('General Admission');
  const [evTierPrice, setEvTierPrice] = useState('50');
  const [evTierCap, setEvTierCap] = useState('300');
  const [evFaceRequired, setEvFaceRequired] = useState(true);
  const [creating, setCreating] = useState(false);

  const eventPasses = useMemo(
    () => allPasses.filter((p) => p.eventId === selectedEvent.id),
    [allPasses, selectedEvent.id]
  );

  const eventOrders = useMemo(
    () => orders.filter((o) => o.eventId === selectedEvent.id),
    [orders, selectedEvent.id]
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evVenue.trim()) {
      pushToast(
        'Missing Fields',
        'Please enter an Event Title and Venue.',
        'warning'
      );
      return;
    }
    setCreating(true);
    await createNewEvent({
      title: evTitle,
      subtitle: evSubtitle,
      venue: evVenue,
      city: evCity,
      dateLabel: evDate,
      category: evCategory,
      faceRequired: evFaceRequired,
      tiers: [
        {
          name: evTierName || 'General Admission',
          price: Number(evTierPrice) || 50,
          cap: Number(evTierCap) || 300,
        },
      ],
    });
    setCreating(false);
    setShowCreateModal(false);
    setEvTitle('');
    setEvSubtitle('');
    setEvVenue('');
    setEvCity('');
    setEvDate('');
  };

  const handleSaveTierEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTier) return;
    updateEventTier(selectedEvent.id, editingTier.id, {
      price: Math.max(1, Number(editPrice) || editingTier.price),
      cap: Math.max(editingTier.sold, Number(editCap) || editingTier.cap),
    });
    setEditingTier(null);
  };

  const handleAddTierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTierName.trim()) return;
    addEventTier(selectedEvent.id, {
      code: newTierName.slice(0, 3).toUpperCase(),
      name: newTierName.trim(),
      description: 'Organizer ticket tier.',
      price: Math.max(1, Number(newTierPrice) || 50),
      cap: Math.max(10, Number(newTierCap) || 100),
      sectionLabel: newTierName.trim(),
    });
    setShowAddTier(false);
    setNewTierName('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
            Organizer Dashboard
          </h1>
          <p className="text-[14px] text-[#464555]">
            Create events, manage ticket tiers, and monitor sales &amp; ticket
            status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedEvent.id}
            onChange={(e) => selectEvent(e.target.value, false)}
            className="h-10 px-3.5 rounded-xl bg-[#ffffff] border border-[#e3e2e0] text-[14px] font-semibold text-[#1a1c1b]"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title} ({ev.status})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => toggleEventPublish(selectedEvent.id)}
            className="h-10 px-4 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] bg-[#ffffff] text-[13px] font-bold text-[#1a1c1b] cursor-pointer"
          >
            {selectedEvent.published ? 'Unpublish Event' : 'Publish Event'}
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="h-10 px-4 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white text-[13px] font-bold cursor-pointer"
          >
            + Create Event
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-5">
          <div className="text-[12px] font-bold uppercase text-[#777587]">
            Tickets Sold
          </div>
          <div className="text-[24px] font-extrabold text-[#1a1c1b] tabular-nums mt-1">
            {selectedEvent.totalIssued.toLocaleString()} /{' '}
            {selectedEvent.totalCapacity.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-5">
          <div className="text-[12px] font-bold uppercase text-[#777587]">
            Gross Sales
          </div>
          <div className="text-[24px] font-extrabold text-[#1a1c1b] tabular-nums mt-1">
            ${selectedEvent.grossSales.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-5">
          <div className="text-[12px] font-bold uppercase text-[#777587]">
            Gate Check-Ins
          </div>
          <div className="text-[24px] font-extrabold text-[#006c49] tabular-nums mt-1">
            {selectedEvent.checkIns}
          </div>
        </div>
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-5">
          <div className="text-[12px] font-bold uppercase text-[#777587]">
            Face Verification
          </div>
          <div className="text-[24px] font-extrabold text-[#3525cd] mt-1">
            {selectedEvent.faceRequired ? 'Required' : 'Optional'}
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-2 border-b border-[#e3e2e0] pb-2">
        {[
          { id: 'overview' as const, label: 'Ticket Information & Ownership' },
          { id: 'tiers' as const, label: 'Manage Ticket Tiers' },
          { id: 'sales' as const, label: 'Recent Orders' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#e2dfff] text-[#0f0069]'
                : 'text-[#464555] hover:bg-[#efeeec]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Ticket Information & Ownership */}
      {activeTab === 'overview' && (
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#efeeec]">
            <h2 className="text-[17px] font-bold text-[#1a1c1b]">
              Issued Tickets ({eventPasses.length})
            </h2>
          </div>
          {eventPasses.length === 0 ? (
            <div className="p-8 text-center text-[14px] text-[#777587]">
              No customer tickets minted for this event yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="bg-[#f4f3f1] text-[12px] font-bold uppercase text-[#464555]">
                    <th className="py-3 px-4">Ticket ID</th>
                    <th className="py-3 px-4">Holder</th>
                    <th className="py-3 px-4">Tier</th>
                    <th className="py-3 px-4">Owner Wallet</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efeeec]">
                  {eventPasses.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono font-bold text-[#3525cd]">
                        {p.ticketId}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#1a1c1b]">
                        {p.holderName}
                      </td>
                      <td className="py-3 px-4 text-[#464555]">{p.tierName}</td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[#464555]">
                        {p.ownerWallet}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-bold ${
                            p.status === 'Valid'
                              ? 'text-[#006c49]'
                              : 'text-[#ba1a1a]'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Manage Ticket Tiers */}
      {activeTab === 'tiers' && (
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[#1a1c1b]">
              Ticket Tiers
            </h2>
            <button
              type="button"
              onClick={() => setShowAddTier(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#3525cd] text-white text-[12px] font-bold cursor-pointer"
            >
              + Add Tier
            </button>
          </div>
          <div className="space-y-3">
            {selectedEvent.tiers.map((tier) => (
              <div
                key={tier.id}
                className="p-4 rounded-xl bg-[#faf9f7] border border-[#e3e2e0] flex items-center justify-between gap-4"
              >
                <div>
                  <div className="font-bold text-[#1a1c1b]">{tier.name}</div>
                  <div className="text-[13px] text-[#464555] tabular-nums">
                    ${tier.price} USD · {tier.sold} / {tier.cap} sold
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTier(tier);
                    setEditPrice(String(tier.price));
                    setEditCap(String(tier.cap));
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-[#c7c4d8] hover:border-[#3525cd] bg-[#ffffff] text-[12px] font-bold cursor-pointer"
                >
                  Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Recent Orders */}
      {activeTab === 'sales' && (
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-[#efeeec]">
            <h2 className="text-[17px] font-bold text-[#1a1c1b]">
              Order &amp; Payment Records
            </h2>
          </div>
          {eventOrders.length === 0 ? (
            <div className="p-8 text-center text-[14px] text-[#777587]">
              No orders recorded for this event yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="bg-[#f4f3f1] text-[12px] font-bold uppercase text-[#464555]">
                    <th className="py-3 px-4">Buyer</th>
                    <th className="py-3 px-4">Tickets</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efeeec]">
                  {eventOrders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 px-4 font-bold">{ord.buyerName}</td>
                      <td className="py-3 px-4 text-[#464555]">
                        {ord.tierSummary}
                      </td>
                      <td className="py-3 px-4 text-[#464555]">
                        {ord.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">
                        ${ord.amountUsd.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-[#777587] text-[13px]">
                        {ord.timestamp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-extrabold text-[#1a1c1b]">
                Create &amp; Publish Event
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-[#464555] cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">
                Event Title *
              </label>
              <input
                type="text"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Summer Indie Showcase"
                className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">
                Description
              </label>
              <input
                type="text"
                value={evSubtitle}
                onChange={(e) => setEvSubtitle(e.target.value)}
                placeholder="Live music showcase at fair face-value pricing"
                className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-bold mb-1">
                  Venue *
                </label>
                <input
                  type="text"
                  required
                  value={evVenue}
                  onChange={(e) => setEvVenue(e.target.value)}
                  placeholder="Central Hall"
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold mb-1">City</label>
                <input
                  type="text"
                  value={evCity}
                  onChange={(e) => setEvCity(e.target.value)}
                  placeholder="New York, NY"
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-bold mb-1">
                  Date &amp; Time
                </label>
                <input
                  type="text"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  placeholder="Sat, Dec 20, 2025 · 7:30 PM"
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold mb-1">
                  Category
                </label>
                <select
                  value={evCategory}
                  onChange={(e) =>
                    setEvCategory(e.target.value as EventItem['category'])
                  }
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
                >
                  <option value="Music & Concerts">Music &amp; Concerts</option>
                  <option value="Festivals & Tech">Festivals &amp; Tech</option>
                  <option value="Sports & Games">Sports &amp; Games</option>
                  <option value="Theater & Arts">Theater &amp; Arts</option>
                  <option value="Family & Kids">Family &amp; Kids</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[12px] font-bold mb-1">
                  Ticket Tier
                </label>
                <input
                  type="text"
                  value={evTierName}
                  onChange={(e) => setEvTierName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold mb-1">
                  Price ($)
                </label>
                <input
                  type="number"
                  min={1}
                  value={evTierPrice}
                  onChange={(e) => setEvTierPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold mb-1">
                  Quota
                </label>
                <input
                  type="number"
                  min={1}
                  value={evTierCap}
                  onChange={(e) => setEvTierCap(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[13px]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-[13px] font-semibold">
              <input
                type="checkbox"
                checked={evFaceRequired}
                onChange={(e) => setEvFaceRequired(e.target.checked)}
                className="w-4 h-4 accent-[#3525cd]"
              />
              Require Face Verification at Gate
            </label>

            <button
              type="submit"
              disabled={creating}
              className="w-full h-11 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[14px] cursor-pointer"
            >
              {creating ? 'Publishing On-Chain...' : 'Publish Event'}
            </button>
          </form>
        </div>
      )}

      {/* Edit Tier Modal */}
      {editingTier && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTierEdit}
            className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold">
                Edit {editingTier.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTier(null)}
                className="cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1">
                Price (USD)
              </label>
              <input
                type="number"
                min={1}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1">
                Total Quota (Min {editingTier.sold})
              </label>
              <input
                type="number"
                min={editingTier.sold}
                value={editCap}
                onChange={(e) => setEditCap(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#3525cd] text-white font-bold text-[14px] cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </div>
      )}

      {/* Add Tier Modal */}
      {showAddTier && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddTierSubmit}
            className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold">Add Ticket Tier</h3>
              <button
                type="button"
                onClick={() => setShowAddTier(false)}
                className="cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              type="text"
              required
              value={newTierName}
              onChange={(e) => setNewTierName(e.target.value)}
              placeholder="Tier Name"
              className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0]"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                min={1}
                value={newTierPrice}
                onChange={(e) => setNewTierPrice(e.target.value)}
                placeholder="Price ($)"
                className="h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0]"
              />
              <input
                type="number"
                min={1}
                value={newTierCap}
                onChange={(e) => setNewTierCap(e.target.value)}
                placeholder="Quota"
                className="h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-10 rounded-xl bg-[#3525cd] text-white font-bold text-[14px] cursor-pointer"
            >
              Add Tier
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
