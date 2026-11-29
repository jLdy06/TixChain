import React, { useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { IMAGES } from '../data/mockData';
import {
  EventItem,
  GateTerminal,
  OrderRecord,
  OrganizerSection,
  TicketTier,
} from '../types/tixchain';
import { EventArtwork } from './EventArtwork';

export const OrganizerPortalView: React.FC = () => {
  const {
    events,
    selectedEvent,
    selectEvent,
    orders,
    gates,
    user,
    organizerSection,
    setOrganizerSection,
    setRoute,
    signOutUser,
    updateEventTier,
    addEventTier,
    updateAntiScalpPolicy,
    createNewEvent,
    testGateTerminal,
    runFleetSelfTest,
    settleEscrow,
    pushToast,
  } = useTixChain();

  const [adminRole, setAdminRole] = useState<'Organizer' | 'Super Admin'>(
    user.role === 'admin' ? 'Super Admin' : 'Organizer'
  );
  const [orderSearch, setOrderSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [editingTier, setEditingTier] = useState<TicketTier | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editCap, setEditCap] = useState('');

  const [showAddTier, setShowAddTier] = useState(false);
  const [newTierName, setNewTierName] = useState('');
  const [newTierCode, setNewTierCode] = useState('BAL');
  const [newTierPrice, setNewTierPrice] = useState('95');
  const [newTierCap, setNewTierCap] = useState('250');

  const [showAntiScalpModal, setShowAntiScalpModal] = useState(false);
  const [sliderCap, setSliderCap] = useState(selectedEvent.resaleCapPercent);
  const [sliderRoyalty, setSliderRoyalty] = useState(
    selectedEvent.royaltyPercent
  );

  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [createError, setCreateError] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evSubtitle, setEvSubtitle] = useState('');
  const [evVenue, setEvVenue] = useState('');
  const [evCity, setEvCity] = useState('New York, NY');
  const [evDate, setEvDate] = useState('Sat, Dec 20, 2025 · 7:30 PM');
  const [evDoors, setEvDoors] = useState('6:30 PM');
  const [evHeadliner, setEvHeadliner] = useState('');
  const [evCategory, setEvCategory] =
    useState<EventItem['category']>('Music & Concerts');
  const [evImageUrl, setEvImageUrl] = useState<string>('');
  const [evResaleCap, setEvResaleCap] = useState('10');
  const [evRoyalty, setEvRoyalty] = useState('5');
  const [evFacePass, setEvFacePass] = useState(true);
  const [evTiers, setEvTiers] = useState<
    Array<{ name: string; price: string; cap: string }>
  >([
    { name: 'General Admission', price: '55', cap: '1000' },
  ]);

  const [logTerminal, setLogTerminal] = useState<GateTerminal | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const list = orders.filter(
      (o) => !q || `${o.buyerName} ${o.mintHash} ${o.tierSummary} ${o.paymentRail}`.toLowerCase().includes(q)
    );
    return list;
  }, [orders, orderSearch]);

  const issuedPct = Math.min(
    100,
    Number(
      (
        (selectedEvent.totalIssued / Math.max(1, selectedEvent.totalCapacity)) *
        100
      ).toFixed(1)
    )
  );

  const openEditTier = (tier: TicketTier) => {
    setEditingTier(tier);
    setEditPrice(String(tier.price));
    setEditCap(String(tier.cap));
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
      code: newTierCode.trim() || 'NEW',
      name: newTierName.trim(),
      description: 'Official organizer tier protected by anti-scalp smart cap.',
      price: Math.max(1, Number(newTierPrice) || 65),
      cap: Math.max(10, Number(newTierCap) || 200),
      color: 'primary',
      perks: 'Fair Price Guaranteed · Step-Free Gate Access',
      sectionLabel: newTierName.trim(),
    });
    setShowAddTier(false);
    setNewTierName('');
  };

  const handleSaveAntiScalp = (e: React.FormEvent) => {
    e.preventDefault();
    updateAntiScalpPolicy(selectedEvent.id, {
      resaleCapPercent: sliderCap,
      royaltyPercent: sliderRoyalty,
      enforceCeiling: true,
    });
    setShowAntiScalpModal(false);
  };

  const openCreateEventModal = () => {
    setCreateError('');
    setShowCreateEvent(true);
  };

  const handleAddDraftTier = () => {
    if (evTiers.length >= 4) return;
    setEvTiers((prev) => [
      ...prev,
      { name: `VIP Tier ${prev.length + 1}`, price: '95', cap: '250' },
    ]);
  };

  const handleRemoveDraftTier = (index: number) => {
    if (evTiers.length <= 1) return;
    setEvTiers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDraftTierChange = (
    index: number,
    field: 'name' | 'price' | 'cap',
    value: string
  ) => {
    setEvTiers((prev) =>
      prev.map((tier, i) => (i === index ? { ...tier, [field]: value } : tier))
    );
  };

  const handleCreateEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    if (!evTitle.trim()) {
      const msg = 'Please enter an Event Title.';
      setCreateError(msg);
      pushToast('Missing Event Title', msg, 'warning');
      return;
    }
    if (!evVenue.trim()) {
      const msg = 'Please enter a Venue Name.';
      setCreateError(msg);
      pushToast('Missing Venue Name', msg, 'warning');
      return;
    }

    const parsedTiers = evTiers
      .map((t) => ({
        name: t.name.trim(),
        price: Number(t.price),
        cap: Number(t.cap),
      }))
      .filter((t) => t.name.length > 0);

    if (
      parsedTiers.length === 0 ||
      parsedTiers.some(
        (t) =>
          !Number.isFinite(t.price) ||
          t.price < 1 ||
          !Number.isFinite(t.cap) ||
          t.cap < 1
      )
    ) {
      const msg =
        'Each ticket tier needs a name, a price of at least $1, and capacity of at least 1.';
      setCreateError(msg);
      pushToast('Check Ticket Tiers', msg, 'warning');
      return;
    }

    createNewEvent({
      title: evTitle.trim(),
      subtitle: evSubtitle.trim() || undefined,
      venue: evVenue.trim(),
      city: evCity.trim() || 'New York, NY',
      dateLabel: evDate.trim() || 'Sat, Dec 20, 2025 · 7:30 PM',
      doorsTime: evDoors.trim() || '6:30 PM',
      headliner: evHeadliner.trim() || undefined,
      category: evCategory,
      imageUrl: evImageUrl || undefined,
      facePassMandatory: evFacePass,
      tiers: parsedTiers,
      resaleCapPercent: Math.max(0, Math.min(25, Number(evResaleCap) || 10)),
      royaltyPercent: Math.max(0, Math.min(15, Number(evRoyalty) || 5)),
    });

    setShowCreateEvent(false);
    setCreateError('');
    setEvTitle('');
    setEvSubtitle('');
    setEvVenue('');
    setEvHeadliner('');
    setEvImageUrl('');
    setEvTiers([{ name: 'General Admission', price: '55', cap: '1000' }]);
  };

  const handleExportCsv = () => {
    const header =
      'Buyer Name,Payment Rail,Tier Summary,Fiat Amount USD,Polygon Mint Hash,Status,Timestamp\n';
    const rows = filteredOrders
      .map(
        (o) =>
          `"${o.buyerName}","${o.paymentRail}","${o.tierSummary}",${o.fiatAmount.toFixed(
            2
          )},"${o.mintHash}","${o.verificationStatus}","${o.timestamp}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tixchain-${selectedEvent.id}-ledger.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushToast(
      'Ledger CSV Exported',
      `Downloaded ${filteredOrders.length} verified fiat order records.`,
      'success'
    );
  };

  const sidebarItems: Array<{
    id: OrganizerSection;
    label: string;
    icon: string;
  }> = [
    { id: 'overview', label: 'Portal Overview', icon: 'analytics' },
    { id: 'gates', label: 'Gate Scanner & Entry', icon: 'qr_code_scanner' },
    { id: 'tiers', label: 'Tiers & Smart Caps', icon: 'event_seat' },
    { id: 'anti-scalp', label: 'Anti-Scalp Controls', icon: 'gavel' },
  ];

  const showSection = (sec: OrganizerSection) =>
    organizerSection === 'overview' || organizerSection === sec;

  return (
    <div className="min-h-screen bg-[#faf9f7] text-[#1a1c1b] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-72 bg-[#f4f3f1] z-40 flex-col justify-between py-6 px-4 border-r border-[#e9e8e6]">
        <div className="space-y-6">
          <div>
            <button
              type="button"
              onClick={() => setRoute('explore')}
              className="flex items-center gap-3 px-3 py-2 text-left w-full"
            >
              <div className="w-9 h-9 rounded-xl bg-[#3525cd] flex items-center justify-center text-white">
                <span className="material-symbols-outlined text-[20px]">
                  confirmation_number
                </span>
              </div>
              <div>
                <div className="text-[19px] font-extrabold text-[#1a1c1b] leading-tight">
                  TixChain
                </div>
                <div className="text-[12px] text-[#464555] font-medium">
                  Organizer Portal
                </div>
              </div>
            </button>

            <div className="mt-4 mx-2 px-3 py-2 bg-[#ffffff] rounded-xl flex items-center gap-2 text-[12px] font-semibold text-[#006c49]">
              <span className="w-2 h-2 rounded-full bg-[#006c49]" />
              <span>Polygon L2: Active</span>
            </div>
          </div>

          <nav className="space-y-1">
            {sidebarItems.map((item) => {
              const active = organizerSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOrganizerSection(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-semibold transition-all ${
                    active
                      ? 'bg-[#4f46e5] text-white shadow-sm'
                      : 'text-[#464555] hover:bg-[#e9e8e6] hover:text-[#1a1c1b]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setRoute('explore')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-semibold text-[#464555] hover:bg-[#e9e8e6] hover:text-[#1a1c1b] transition-all mt-4"
            >
              <span className="material-symbols-outlined text-[20px]">
                arrow_back
              </span>
              <span>Back to Consumer App</span>
            </button>
          </nav>
        </div>

        <div className="p-3 bg-[#ffffff] rounded-2xl space-y-2.5">
          <div className="flex items-center gap-3">
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover"
            />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold text-[#1a1c1b] truncate">
                {user.name}
              </div>
              <div className="text-[11px] font-semibold text-[#006c49] truncate">
                {adminRole} · {user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={signOutUser}
            className="w-full py-2 rounded-xl bg-[#ffdad6] hover:bg-[#ffc6be] text-[#93000a] text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">
              logout
            </span>
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        {/* Workspace Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#faf9f7]/92 backdrop-blur-xl border-b border-[#e9e8e6] px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-xl bg-[#efeeec]"
              aria-label="Toggle organizer menu"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <span className="text-[13px] font-bold text-[#006c49] flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">
                verified_user
              </span>
              Contract Verified
            </span>
            <span className="hidden sm:inline text-[12px] text-[#777587]">
              Concierge: 1-800-TIX-CARE
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 bg-[#efeeec] rounded-xl text-[12px] font-mono font-semibold text-[#1a1c1b]">
              <span className="material-symbols-outlined text-[15px] text-[#3525cd]">
                account_balance_wallet
              </span>
              {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}{' '}
              (Read-Only)
            </span>
            <button
              type="button"
              onClick={() => setRoute('explore')}
              className="lg:hidden px-3 py-1.5 rounded-xl bg-[#e2dfff] text-[#0f0069] text-[12px] font-bold"
            >
              Consumer App
            </button>
          </div>
        </header>

        {/* Mobile Section Switcher */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#ffffff] border-b border-[#e3e2e0] p-4 flex flex-wrap gap-2">
            {sidebarItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setOrganizerSection(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2 rounded-xl text-[13px] font-bold ${
                  organizerSection === item.id
                    ? 'bg-[#3525cd] text-white'
                    : 'bg-[#f4f3f1] text-[#1a1c1b]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={signOutUser}
              className="px-3 py-2 rounded-xl text-[13px] font-bold bg-[#ffdad6] text-[#93000a]"
            >
              Log Out
            </button>
          </div>
        )}

        {/* Event Switcher & Action Bar */}
        <section className="bg-[#f4f3f1] px-6 py-4 border-b border-[#e9e8e6]">
          <div className="max-w-[1320px] mx-auto flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="bg-[#ffffff] px-4 py-2 rounded-xl shadow-xs flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#006c49]" />
                <span className="text-[12px] font-semibold text-[#464555]">
                  Live Event:
                </span>
                <select
                  value={selectedEvent.id}
                  onChange={(e) => selectEvent(e.target.value, false)}
                  aria-label="Switch live event"
                  className="bg-transparent text-[15px] font-bold text-[#1a1c1b] focus:outline-none cursor-pointer"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-[12px] font-bold text-[#006c49]">
                {selectedEvent.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center bg-[#ffffff] p-1 rounded-xl shadow-xs">
                {(['Organizer', 'Super Admin'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAdminRole(r)}
                    className={`px-3.5 py-1.5 rounded-lg text-[13px] font-bold transition-all ${
                      adminRole === r
                        ? 'bg-[#3525cd] text-white'
                        : 'text-[#464555]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => selectEvent(selectedEvent.id, true)}
                className="px-3.5 py-2.5 rounded-xl bg-[#ffffff] hover:bg-[#e2dfff] text-[#1a1c1b] hover:text-[#0f0069] font-bold text-[13px] flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  open_in_new
                </span>
                <span>Preview Event</span>
              </button>

              <button
                type="button"
                onClick={openCreateEventModal}
                className="px-4 py-2.5 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[14px] flex items-center gap-2 shadow-sm transition-colors"
              >
                <span className="material-symbols-outlined text-[19px]">
                  add_circle
                </span>
                <span>Create New Event</span>
              </button>
            </div>
          </div>
        </section>

        <div className="max-w-[1320px] mx-auto w-full p-6 space-y-8">
          {/* Operations Command Deck Hero */}
          {organizerSection === 'overview' && (
            <div className="rounded-2xl overflow-hidden bg-[#ffffff] shadow-sm border border-[#efeeec] grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
                <div>
                  <div className="text-[12px] font-bold uppercase tracking-wider text-[#3525cd] mb-2">
                    {selectedEvent.venue} · Gate Scanner Linked
                  </div>
                  <h1 className="text-[28px] sm:text-[34px] font-extrabold text-[#1a1c1b] leading-tight">
                    Operations Command Deck
                  </h1>
                  <p className="text-[15px] text-[#464555] mt-2 max-w-xl leading-relaxed">
                    Automated token inventory, smart anti-scalp enforcement,
                    real-time Stripe &amp; QRIS fiat settlement, and offline
                    turnstile verification telemetry.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[12px] font-semibold">
                  <span className="px-3 py-1.5 rounded-lg bg-[#f4f3f1] font-mono text-[#1a1c1b]">
                    Contract: {selectedEvent.contractAddress}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#f4f3f1] text-[#1a1c1b] tabular-nums">
                    Throughput: 84 txn/min
                  </span>
                  <span className="text-[#006c49]">
                    ● Polygon L2 Mainnet Active
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 relative min-h-[210px]">
                <EventArtwork event={selectedEvent} />
                <div className="absolute bottom-4 right-4 bg-[#ffffff]/92 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-sm flex items-center gap-2.5">
                  <span className="material-symbols-outlined text-[#006c49] text-[20px]">
                    nest_cam_floodlight
                  </span>
                  <div>
                    <div className="text-[12px] font-bold text-[#1a1c1b]">
                      Gate 1–4 Queues: Normal
                    </div>
                    <div className="text-[11px] text-[#464555]">
                      0m wait · 60 FPS Optical Ready
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <div className="bg-[#ffffff] p-5 rounded-2xl shadow-xs border border-[#efeeec] flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[12px] font-semibold text-[#464555]">
                    Total Gross Settlement
                  </div>
                  <div className="text-[28px] font-extrabold text-[#1a1c1b] mt-1 tabular-nums">
                    ${selectedEvent.grossSettlement.toLocaleString()}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#6cf8bb]/40 text-[#006c49] flex items-center justify-center">
                  <span className="material-symbols-outlined">payments</span>
                </div>
              </div>
              <div className="mt-4 text-[12px] font-semibold text-[#006c49]">
                Cards, QRIS &amp; Direct Debit Settled
              </div>
            </div>

            <div className="bg-[#ffffff] p-5 rounded-2xl shadow-xs border border-[#efeeec] flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[12px] font-semibold text-[#464555]">
                    Tickets Issued
                  </div>
                  <div className="text-[28px] font-extrabold text-[#1a1c1b] mt-1 tabular-nums">
                    {selectedEvent.totalIssued.toLocaleString()}{' '}
                    <span className="text-[14px] font-medium text-[#777587]">
                      / {selectedEvent.totalCapacity.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#e2dfff] text-[#3525cd] flex items-center justify-center">
                  <span className="material-symbols-outlined">
                    confirmation_number
                  </span>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                <div className="w-full h-2 rounded-full bg-[#e9e8e6] overflow-hidden">
                  <div
                    className="h-full bg-[#3525cd] rounded-full"
                    style={{ width: `${issuedPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[12px] tabular-nums">
                  <span className="font-bold text-[#3525cd]">
                    {issuedPct}% Allocated
                  </span>
                  <span className="text-[#464555]">
                    {(
                      selectedEvent.totalCapacity - selectedEvent.totalIssued
                    ).toLocaleString()}{' '}
                    Remaining
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#ffffff] p-5 rounded-2xl shadow-xs border border-[#efeeec] flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[12px] font-semibold text-[#464555]">
                    Turnstile Check-ins
                  </div>
                  <div className="text-[28px] font-extrabold text-[#1a1c1b] mt-1 tabular-nums">
                    {selectedEvent.checkIns}{' '}
                    <span className="text-[14px] font-medium text-[#777587]">
                      / {selectedEvent.totalIssued.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#efeeec] text-[#464555] flex items-center justify-center">
                  <span className="material-symbols-outlined">
                    sensor_occupied
                  </span>
                </div>
              </div>
              <div className="mt-4 text-[12px] text-[#464555]">
                Doors open {selectedEvent.doorsTime} · Face Pass Ready
              </div>
            </div>

            <div className="bg-[#ffffff] p-5 rounded-2xl shadow-xs border border-[#efeeec] flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[12px] font-semibold text-[#464555]">
                    Scalper Resale Violations
                  </div>
                  <div className="text-[28px] font-extrabold text-[#1a1c1b] mt-1 tabular-nums">
                    {selectedEvent.scalperBlocked}{' '}
                    <span className="text-[13px] font-bold text-[#006c49]">
                      Blocked
                    </span>
                  </div>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#6cf8bb]/35 text-[#006c49] flex items-center justify-center">
                  <span className="material-symbols-outlined">gavel</span>
                </div>
              </div>
              <div className="mt-4 text-[12px] font-semibold text-[#006c49]">
                100% Auto-Neutralized (&gt;+{selectedEvent.resaleCapPercent}%)
              </div>
            </div>
          </div>

          {/* Interactive Management Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 8 cols: Tiers & Gate Scanner Fleet */}
            <div className="lg:col-span-8 space-y-6">
              {showSection('tiers') && (
                <div className="bg-[#ffffff] p-6 rounded-2xl shadow-xs border border-[#efeeec] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[20px] font-bold text-[#1a1c1b]">
                        Ticket Tiers &amp; Smart Caps
                      </h2>
                      <p className="text-[13px] text-[#464555]">
                        On-chain mint caps, upfront pricing, and contract tier
                        allocation.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddTier(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#e9e8e6] hover:bg-[#e3e2e0] text-[#1a1c1b] text-[13px] font-bold flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        add
                      </span>
                      <span>Add Tier</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[14px]">
                      <thead>
                        <tr className="text-[12px] text-[#464555] bg-[#f4f3f1]">
                          <th className="py-3 px-4 rounded-l-xl">Tier</th>
                          <th className="py-3 px-4">Price</th>
                          <th className="py-3 px-4">Sold / Cap</th>
                          <th className="py-3 px-4">Allocation</th>
                          <th className="py-3 px-4">Token ID</th>
                          <th className="py-3 px-4 text-right rounded-r-xl">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f4f3f1]">
                        {selectedEvent.tiers.map((tier) => {
                          const pct = Math.min(
                            100,
                            Math.round((tier.sold / Math.max(1, tier.cap)) * 100)
                          );
                          return (
                            <tr key={tier.id} className="hover:bg-[#faf9f7]">
                              <td className="py-3.5 px-4 font-bold text-[#1a1c1b]">
                                <div>{tier.name}</div>
                                <div className="text-[12px] font-normal text-[#777587]">
                                  {tier.sectionLabel}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-bold tabular-nums">
                                ${tier.price.toFixed(2)}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums">
                                {tier.sold} / {tier.cap}
                              </td>
                              <td className="py-3.5 px-4 w-36">
                                <div className="w-full h-2 rounded-full bg-[#e9e8e6] overflow-hidden">
                                  <div
                                    className="h-full bg-[#3525cd] rounded-full"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                                <div className="text-[11px] text-[#464555] text-right mt-1 tabular-nums">
                                  {pct}%
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-[12px] text-[#464555]">
                                {tier.tokenId}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => openEditTier(tier)}
                                  className="px-3 py-1.5 rounded-lg bg-[#efeeec] hover:bg-[#e3e2e0] text-[12px] font-bold"
                                >
                                  Edit Tier
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {showSection('gates') && (
                <div className="bg-[#ffffff] p-6 rounded-2xl shadow-xs border border-[#efeeec] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[20px] font-bold text-[#1a1c1b]">
                        Hardware Gate Scanner Fleet ({gates.length} Online)
                      </h2>
                      <p className="text-[13px] text-[#464555]">
                        Turnstile optics, offline hash verification cache, and
                        battery telemetry.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={runFleetSelfTest}
                      className="px-4 py-2 rounded-xl bg-[#e9e8e6] hover:bg-[#e3e2e0] text-[13px] font-bold flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        network_check
                      </span>
                      <span>Run Fleet Self-Test</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {gates.map((g) => (
                      <div
                        key={g.id}
                        className="p-4 rounded-xl bg-[#f4f3f1] space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#006c49]" />
                            <span className="text-[14px] font-bold text-[#1a1c1b]">
                              {g.name} ({g.zone})
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-[#006c49]">
                            {g.status}
                          </span>
                        </div>

                        <div className="space-y-1 text-[12px] text-[#464555] tabular-nums">
                          <div className="flex justify-between">
                            <span>Optical NFC / QR Engine:</span>
                            <span className="font-semibold text-[#1a1c1b]">
                              {g.fps} FPS Active
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Device Battery:</span>
                            <span className="font-semibold text-[#006c49]">
                              {g.battery}% {g.mainsPowered ? '(Mains)' : ''}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Local Hash Cache:</span>
                            <span className="font-mono text-[#1a1c1b]">
                              {g.cachedHashes.toLocaleString()} Synced
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => testGateTerminal(g.id)}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#ffffff] hover:bg-[#e2dfff] text-[12px] font-bold text-[#1a1c1b] transition-colors"
                          >
                            Test Buzzer &amp; Gate
                          </button>
                          <button
                            type="button"
                            onClick={() => setLogTerminal(g)}
                            className="p-2 rounded-lg bg-[#ffffff] hover:text-[#3525cd]"
                            title="View Terminal Logs"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              terminal
                            </span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right 4 cols: Anti-Scalp Policy & Fiat Settlement */}
            <div className="lg:col-span-4 space-y-6">
              {showSection('anti-scalp') && (
                <div className="bg-[#ffffff] p-6 rounded-2xl shadow-xs border border-[#efeeec] space-y-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-[19px] font-bold text-[#1a1c1b] flex items-center gap-2">
                        <span className="material-symbols-outlined text-[#3525cd]">
                          shield
                        </span>
                        Anti-Scalper Policy
                      </h3>
                      <p className="text-[13px] text-[#464555] mt-1">
                        Smart contract resale ceilings &amp; royalty routing.
                      </p>
                    </div>
                    <span className="text-[12px] font-bold text-[#006c49]">
                      {selectedEvent.enforceCeiling ? 'Enforced' : 'Paused'}
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-[#f4f3f1] flex items-center justify-between">
                    <div>
                      <div className="text-[13px] font-bold text-[#1a1c1b]">
                        Enforce Resale Ceiling
                      </div>
                      <div className="text-[12px] text-[#464555] tabular-nums">
                        +{selectedEvent.resaleCapPercent}% MSRP Max Allowed
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={selectedEvent.enforceCeiling}
                      onChange={(e) =>
                        updateAntiScalpPolicy(selectedEvent.id, {
                          enforceCeiling: e.target.checked,
                        })
                      }
                      className="w-5 h-5 accent-[#3525cd] cursor-pointer"
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-[#f4f3f1] flex items-center justify-between">
                    <div>
                      <div className="text-[13px] font-bold text-[#1a1c1b]">
                        Organizer Royalty Split
                      </div>
                      <div className="text-[12px] font-semibold text-[#006c49]">
                        Auto-routed on secondary transfer
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-[#ffffff] font-mono font-bold text-[13px] tabular-nums">
                      {selectedEvent.royaltyPercent.toFixed(1)}%
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSliderCap(selectedEvent.resaleCapPercent);
                      setSliderRoyalty(selectedEvent.royaltyPercent);
                      setShowAntiScalpModal(true);
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-[#e9e8e6] hover:bg-[#e3e2e0] text-[14px] font-bold flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      tune
                    </span>
                    <span>Configure Anti-Scalp Policy</span>
                  </button>
                </div>
              )}

              {/* Fiat Settlement Channel */}
              <div className="bg-[#ffffff] p-6 rounded-2xl shadow-xs border border-[#efeeec] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[19px] font-bold text-[#1a1c1b]">
                    Fiat Settlement Channel
                  </h3>
                  <span className="material-symbols-outlined text-[#006c49]">
                    account_balance
                  </span>
                </div>

                <div className="space-y-2.5 text-[13px]">
                  <div className="flex justify-between py-2 border-b border-[#f4f3f1]">
                    <span className="text-[#464555]">Merchant Gateway</span>
                    <span className="font-bold">Stripe + QRIS Instant</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-[#f4f3f1]">
                    <span className="text-[#464555]">Payout Schedule</span>
                    <span className="font-bold">Daily (T+1)</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-[#464555]">Escrow Balance</span>
                    <span className="text-[18px] font-extrabold text-[#3525cd] tabular-nums">
                      ${selectedEvent.grossSettlement.toLocaleString()}.00
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => settleEscrow(selectedEvent.id)}
                  className="w-full py-3 px-4 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white text-[14px] font-bold transition-colors"
                >
                  Initiate Intermediate Settlement
                </button>
              </div>
            </div>
          </div>

          {/* Searchable Fiat Order Ledger */}
          {organizerSection === 'overview' && (
            <div className="bg-[#ffffff] p-6 rounded-2xl shadow-xs border border-[#efeeec] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-[20px] font-bold text-[#1a1c1b]">
                    Recent Fiat Orders &amp; Immutable Hashes
                  </h2>
                  <p className="text-[13px] text-[#464555]">
                    Consumer fiat payments bridged automatically to Polygon L2
                    receipts.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-2.5 text-[#777587] text-[18px]">
                      search
                    </span>
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search hash, buyer..."
                      className="pl-9 pr-4 py-2 rounded-xl bg-[#f4f3f1] text-[14px] w-60 focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    title="Export Ledger CSV"
                    className="px-3.5 py-2 rounded-xl bg-[#efeeec] hover:bg-[#e3e2e0] text-[13px] font-bold flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      download
                    </span>
                    <span className="hidden sm:inline">CSV</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr className="text-[12px] text-[#464555] bg-[#f4f3f1]">
                      <th className="py-3 px-4 rounded-l-xl">Buyer</th>
                      <th className="py-3 px-4">Payment Rail</th>
                      <th className="py-3 px-4">Tier / Qty</th>
                      <th className="py-3 px-4">Fiat Amount</th>
                      <th className="py-3 px-4">Polygon Mint Hash</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right rounded-r-xl">
                        Receipt
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f4f3f1]">
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-[#faf9f7]">
                        <td className="py-3.5 px-4 font-bold text-[#1a1c1b]">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-[#e2dfff] text-[#3525cd] text-[11px] font-bold flex items-center justify-center">
                              {o.initials}
                            </span>
                            <span>{o.buyerName}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[13px]">
                          {o.paymentRail}
                        </td>
                        <td className="py-3.5 px-4 text-[13px]">
                          {o.tierSummary}
                        </td>
                        <td className="py-3.5 px-4 font-bold tabular-nums">
                          ${o.fiatAmount.toFixed(2)} USD
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] text-[#3525cd]">
                          {o.mintHash.slice(0, 12)}...
                        </td>
                        <td className="py-3.5 px-4 text-[12px] font-bold text-[#006c49]">
                          {o.verificationStatus}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(o)}
                            className="px-3 py-1 rounded-lg bg-[#efeeec] hover:bg-[#e3e2e0] text-[12px] font-bold"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edit Tier Modal */}
      {editingTier && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTierEdit}
            className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold">
                Edit Tier: {editingTier.name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTier(null)}
                className="p-1"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1">
                Face Value Price (USD)
              </label>
              <input
                type="number"
                min={1}
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12px] font-bold mb-1">
                Total Smart Supply Cap (Min {editingTier.sold} sold)
              </label>
              <input
                type="number"
                min={editingTier.sold}
                value={editCap}
                onChange={(e) => setEditCap(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px] tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Update Tier Contract
            </button>
          </form>
        </div>
      )}

      {/* Add Tier Modal */}
      {showAddTier && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddTierSubmit}
            className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold">Add Ticket Tier</h3>
              <button
                type="button"
                onClick={() => setShowAddTier(false)}
                className="p-1"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <input
              type="text"
              required
              value={newTierName}
              onChange={(e) => setNewTierName(e.target.value)}
              placeholder="Tier Name (e.g., Sunset Balcony)"
              className="w-full h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px]"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                type="text"
                maxLength={4}
                value={newTierCode}
                onChange={(e) => setNewTierCode(e.target.value)}
                placeholder="Code"
                className="h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px] uppercase"
              />
              <input
                type="number"
                min={1}
                value={newTierPrice}
                onChange={(e) => setNewTierPrice(e.target.value)}
                placeholder="Price $"
                className="h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px]"
              />
              <input
                type="number"
                min={10}
                value={newTierCap}
                onChange={(e) => setNewTierCap(e.target.value)}
                placeholder="Cap"
                className="h-11 px-3 rounded-xl bg-[#f4f3f1] text-[14px]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Mint New Tier
            </button>
          </form>
        </div>
      )}

      {/* Anti-Scalp Configuration Modal */}
      {showAntiScalpModal && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAntiScalp}
            className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold">
                Configure Anti-Scalp Rules
              </h3>
              <button
                type="button"
                onClick={() => setShowAntiScalpModal(false)}
                className="p-1"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <div className="flex justify-between text-[13px] font-bold mb-1">
                <span>Max Resale Markup Ceiling</span>
                <span className="text-[#3525cd] tabular-nums">
                  +{sliderCap}% MSRP
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                value={sliderCap}
                onChange={(e) => setSliderCap(Number(e.target.value))}
                className="w-full accent-[#3525cd]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[13px] font-bold mb-1">
                <span>Organizer Secondary Royalty</span>
                <span className="text-[#006c49] tabular-nums">
                  {sliderRoyalty}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                value={sliderRoyalty}
                onChange={(e) => setSliderRoyalty(Number(e.target.value))}
                className="w-full accent-[#006c49]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Save Smart Contract Rules
            </button>
          </form>
        </div>
      )}

      {/* Create New Event Modal */}
      {showCreateEvent && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            noValidate
            onSubmit={handleCreateEventSubmit}
            className="bg-[#ffffff] rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#efeeec] pb-3">
              <div>
                <h3 className="text-[20px] font-extrabold text-[#1a1c1b]">
                  Create New Event
                </h3>
                <p className="text-[13px] text-[#464555]">
                  Publishes immediately to Explore Events with anti-scalp resale controls.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateEvent(false)}
                className="p-1.5 rounded-full hover:bg-[#f4f3f1]"
                aria-label="Close modal"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-[13px] font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">
                  error
                </span>
                <span>{createError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Event Title *
                </label>
                <input
                  type="text"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="e.g., Moonlight Chamber Concert"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Description / Subtitle
                </label>
                <input
                  type="text"
                  value={evSubtitle}
                  onChange={(e) => setEvSubtitle(e.target.value)}
                  placeholder="Evening acoustic showcase under the stars with step-free access..."
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Venue Name *
                </label>
                <input
                  type="text"
                  value={evVenue}
                  onChange={(e) => setEvVenue(e.target.value)}
                  placeholder="e.g., Botanical Garden Pavilion"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={evCity}
                  onChange={(e) => setEvCity(e.target.value)}
                  placeholder="New York, NY"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Date &amp; Time
                </label>
                <input
                  type="text"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  placeholder="Sat, Dec 20, 2025 · 7:30 PM"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Category
                </label>
                <select
                  value={evCategory}
                  onChange={(e) =>
                    setEvCategory(e.target.value as EventItem['category'])
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] font-semibold focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                >
                  <option value="Music & Concerts">Music &amp; Concerts</option>
                  <option value="Family & Kids">Family &amp; Kids</option>
                  <option value="Theater & Arts">Theater &amp; Arts</option>
                  <option value="Sports & Games">Sports &amp; Games</option>
                  <option value="Festivals & Tech">Festivals &amp; Tech</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Doors Open
                </label>
                <input
                  type="text"
                  value={evDoors}
                  onChange={(e) => setEvDoors(e.target.value)}
                  placeholder="6:30 PM"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Headliner / Host
                </label>
                <input
                  type="text"
                  value={evHeadliner}
                  onChange={(e) => setEvHeadliner(e.target.value)}
                  placeholder="Verified Organizer Series"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>
            </div>

            {/* Cover Artwork Picker */}
            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1.5">
                Cover Artwork
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <button
                  type="button"
                  onClick={() => setEvImageUrl('')}
                  className={`h-14 rounded-xl border-2 text-[11px] font-bold flex items-center justify-center px-1 text-center transition-all ${
                    evImageUrl === ''
                      ? 'border-[#3525cd] bg-[#e2dfff] text-[#0f0069]'
                      : 'border-[#efeeec] bg-[#f4f3f1] text-[#464555]'
                  }`}
                >
                  Auto Cover
                </button>
                {[
                  { label: 'Symphony', url: IMAGES.symphony },
                  { label: 'Electronic', url: IMAGES.aura },
                  { label: 'Summit', url: IMAGES.techSummit },
                  { label: 'Stadium', url: IMAGES.soccer },
                  { label: 'Jazz Club', url: IMAGES.jazz },
                ].map((art) => (
                  <button
                    key={art.label}
                    type="button"
                    onClick={() => setEvImageUrl(art.url)}
                    className={`h-14 rounded-xl overflow-hidden border-2 relative transition-all ${
                      evImageUrl === art.url
                        ? 'border-[#3525cd] ring-2 ring-[#3525cd]/30'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={art.url}
                      alt={art.label}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] font-bold py-0.5 text-center">
                      {art.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Ticket Tiers Builder */}
            <div className="bg-[#f4f3f1] p-4 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-[#1a1c1b]">
                  Ticket Tiers ({evTiers.length})
                </span>
                {evTiers.length < 4 && (
                  <button
                    type="button"
                    onClick={handleAddDraftTier}
                    className="text-[12px] font-bold text-[#3525cd] hover:underline flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      add
                    </span>
                    Add Another Tier
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {evTiers.map((tier, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-end bg-[#ffffff] p-2.5 rounded-xl"
                  >
                    <div className="col-span-5">
                      <label className="block text-[11px] font-bold text-[#464555] mb-0.5">
                        Tier Name
                      </label>
                      <input
                        type="text"
                        value={tier.name}
                        onChange={(e) =>
                          handleDraftTierChange(idx, 'name', e.target.value)
                        }
                        placeholder="General Admission"
                        className="w-full h-9 px-2.5 rounded-lg bg-[#f4f3f1] text-[13px]"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[11px] font-bold text-[#464555] mb-0.5">
                        Price ($)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={tier.price}
                        onChange={(e) =>
                          handleDraftTierChange(idx, 'price', e.target.value)
                        }
                        className="w-full h-9 px-2.5 rounded-lg bg-[#f4f3f1] text-[13px] tabular-nums"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[11px] font-bold text-[#464555] mb-0.5">
                        Capacity
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={tier.cap}
                        onChange={(e) =>
                          handleDraftTierChange(idx, 'cap', e.target.value)
                        }
                        className="w-full h-9 px-2.5 rounded-lg bg-[#f4f3f1] text-[13px] tabular-nums"
                      />
                    </div>
                    <div className="col-span-1 flex justify-end">
                      {evTiers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftTier(idx)}
                          className="h-9 w-9 rounded-lg text-[#ba1a1a] hover:bg-[#ffdad6]/50 flex items-center justify-center"
                          aria-label="Remove tier"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            delete
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Anti-Scalp & Face Pass Settings */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Max Resale Cap (+%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={25}
                  value={evResaleCap}
                  onChange={(e) => setEvResaleCap(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] text-[13px] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                  Organizer Royalty (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={evRoyalty}
                  onChange={(e) => setEvRoyalty(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] text-[13px] tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 pt-4 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={evFacePass}
                  onChange={(e) => setEvFacePass(e.target.checked)}
                  className="w-4 h-4 accent-[#3525cd]"
                />
                <span className="text-[13px] font-bold text-[#1a1c1b]">
                  Mandatory Face Pass
                </span>
              </label>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateEvent(false)}
                className="px-5 h-12 rounded-full bg-[#efeeec] hover:bg-[#e3e2e0] text-[#1a1c1b] font-bold text-[14px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-12 rounded-full bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px] shadow-md transition-colors"
              >
                Publish &amp; Deploy Event
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Terminal Logs Modal */}
      {logTerminal && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#ffffff] rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold">
                {logTerminal.name} · Telemetry Logs
              </h3>
              <button
                type="button"
                onClick={() => setLogTerminal(null)}
                className="p-1"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="bg-[#2f3130] text-[#f1f1ef] p-4 rounded-2xl font-mono text-[12px] space-y-1.5 max-h-60 overflow-y-auto">
              {logTerminal.logs.map((line, idx) => (
                <div key={idx}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Order Receipt Audit Modal */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#ffffff] rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[19px] font-bold">Fiat Receipt Audit</h3>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="p-1"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-2 text-[14px] bg-[#f4f3f1] p-4 rounded-2xl">
              <div>
                <strong>Buyer:</strong> {receiptOrder.buyerName}
              </div>
              <div>
                <strong>Payment Rail:</strong> {receiptOrder.paymentRail}
              </div>
              <div>
                <strong>Allocation:</strong> {receiptOrder.tierSummary}
              </div>
              <div>
                <strong>Settled Fiat:</strong> $
                {receiptOrder.fiatAmount.toFixed(2)} USD
              </div>
              <div className="font-mono text-[12px] text-[#3525cd] break-all">
                <strong>Mint Hash:</strong> {receiptOrder.mintHash}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setReceiptOrder(null)}
              className="w-full h-11 rounded-full bg-[#3525cd] text-white font-bold text-[14px]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
