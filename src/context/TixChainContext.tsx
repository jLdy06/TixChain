import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEMO_ACCOUNTS,
  IMAGES,
  INITIAL_EVENTS,
  INITIAL_GATES,
  INITIAL_ORDERS,
  INITIAL_PASSES,
  INITIAL_USER,
} from '../data/mockData';
import { ethers } from 'ethers';
import {
  connectBrowserWallet,
  createChainEvent,
  ensurePassChainHistory,
} from '../services/blockchainTracker';
import {
  AuthAccount,
  EventItem,
  GateTerminal,
  OrderRecord,
  OrganizerSection,
  PassItem,
  PaymentMethod,
  SavedCard,
  TicketChainAction,
  TicketTier,
  ToastMessage,
  UserProfile,
  UserRole,
  ViewRoute,
} from '../types/tixchain';

const STORAGE_KEY = 'tixchain_app_state_v2';

interface CartSelection {
  [tierId: string]: number;
}

interface PersistedState {
  events: EventItem[];
  passes: PassItem[];
  orders: OrderRecord[];
  gates: GateTerminal[];
  accounts: AuthAccount[];
  user: UserProfile;
  selectedEventId: string;
  cart: CartSelection;
  accessibleSeating: boolean;
  largePrint: boolean;
}

interface TixChainContextValue {
  route: ViewRoute;
  setRoute: (route: ViewRoute) => void;
  organizerSection: OrganizerSection;
  setOrganizerSection: (section: OrganizerSection) => void;
  events: EventItem[];
  selectedEvent: EventItem;
  selectEvent: (eventId: string, navigateToDetails?: boolean) => void;
  cart: CartSelection;
  setTierQuantity: (tierId: string, delta: number) => void;
  setExactTierQuantity: (tierId: string, qty: number) => void;
  clearCartForEvent: () => void;
  accessibleSeating: boolean;
  setAccessibleSeating: (val: boolean) => void;
  largePrint: boolean;
  toggleLargePrint: () => void;
  passes: PassItem[];
  orders: OrderRecord[];
  gates: GateTerminal[];
  user: UserProfile;
  toasts: ToastMessage[];
  pushToast: (
    title: string,
    description: string,
    tone?: ToastMessage['tone']
  ) => void;
  dismissToast: (id: string) => void;
  completeFiatCheckout: (params: {
    attendeeName: string;
    attendeeEmail: string;
    attendeePhone: string;
    paymentMethod: PaymentMethod;
    paymentSummary: string;
    holdTogether: boolean;
    guestName?: string;
    guestEmail?: string;
  }) => PassItem[];
  assignPassGuest: (passId: string, guestName: string, guestEmail: string) => void;
  markPassAddedToWallet: (passId: string) => void;
  markPassCheckedIn: (passId: string) => void;
  resellPass: (
    passId: string,
    askingPrice: number
  ) => { ok: boolean; message: string };
  refundPass: (passId: string) => void;
  appendPassChainEvent: (
    passId: string,
    params: {
      action: TicketChainAction;
      label: string;
      actor: string;
      details: string;
      blockNumber?: number;
      network?: 'Polygon Amoy' | 'Polygon PoS';
      txHash?: string;
      signature?: string;
      onChainConfirmed?: boolean;
      setAnchoredTxHash?: string;
    }
  ) => void;
  connectLiveWallet: () => Promise<string | null>;
  enrollFacePass: (customHash?: string) => void;
  switchWalletSigner: () => void;
  addSavedCard: (card: Omit<SavedCard, 'id' | 'isDefault'>) => void;
  accounts: AuthAccount[];
  signInWithCredentials: (params: {
    email: string;
    password: string;
    expectedRole?: UserRole;
  }) => boolean;
  registerAccount: (params: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    facePassEnrolled: boolean;
  }) => boolean;
  signInUser: (params: {
    name?: string;
    email: string;
    role: UserRole;
    facePassEnrolled?: boolean;
  }) => void;
  signOutUser: () => void;
  updateEventTier: (
    eventId: string,
    tierId: string,
    updates: Partial<Pick<TicketTier, 'name' | 'price' | 'cap' | 'description'>>
  ) => void;
  addEventTier: (
    eventId: string,
    tier: Omit<TicketTier, 'id' | 'sold' | 'tokenId'>
  ) => void;
  updateAntiScalpPolicy: (
    eventId: string,
    updates: Partial<
      Pick<EventItem, 'enforceCeiling' | 'resaleCapPercent' | 'royaltyPercent'>
    >
  ) => void;
  createNewEvent: (params: {
    title: string;
    subtitle?: string;
    venue: string;
    city: string;
    dateLabel: string;
    doorsTime?: string;
    performanceTime?: string;
    category: EventItem['category'];
    headliner?: string;
    imageUrl?: string;
    facePassMandatory?: boolean;
    tierName?: string;
    tierPrice?: number;
    tierCap?: number;
    tiers?: Array<{
      name: string;
      price: number;
      cap: number;
      sectionLabel?: string;
    }>;
    resaleCapPercent: number;
    royaltyPercent: number;
  }) => EventItem;
  testGateTerminal: (gateId: string) => void;
  runFleetSelfTest: () => void;
  settleEscrow: (eventId: string) => void;
}

const TixChainContext = createContext<TixChainContextValue | null>(null);

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.events && parsed.passes && parsed.user) {
        return {
          events: parsed.events,
          passes: parsed.passes,
          orders: parsed.orders || INITIAL_ORDERS,
          gates: parsed.gates || INITIAL_GATES,
          accounts: parsed.accounts || DEMO_ACCOUNTS,
          user: parsed.user,
          selectedEventId: parsed.selectedEventId || INITIAL_EVENTS[0].id,
          cart: parsed.cart || { 'tier-lawn': 2 },
          accessibleSeating: parsed.accessibleSeating ?? false,
          largePrint: parsed.largePrint ?? false,
        };
      }
    }
  } catch {
    // Fallback to clean seed state if localStorage is unavailable or malformed
  }
  return {
    events: INITIAL_EVENTS,
    passes: INITIAL_PASSES,
    orders: INITIAL_ORDERS,
    gates: INITIAL_GATES,
    accounts: DEMO_ACCOUNTS,
    user: INITIAL_USER,
    selectedEventId: INITIAL_EVENTS[0].id,
    cart: { 'tier-lawn': 2 },
    accessibleSeating: false,
    largePrint: false,
  };
}

function randomHex(len: number): string {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function TixChainProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);
  const [route, setRouteState] = useState<ViewRoute>('explore');
  const [organizerSection, setOrganizerSection] =
    useState<OrganizerSection>('overview');

  const [events, setEvents] = useState<EventItem[]>(initial.events);
  const [passes, setPasses] = useState<PassItem[]>(initial.passes);
  const [orders, setOrders] = useState<OrderRecord[]>(initial.orders);
  const [gates, setGates] = useState<GateTerminal[]>(initial.gates);
  const [accounts, setAccounts] = useState<AuthAccount[]>(initial.accounts);
  const [user, setUser] = useState<UserProfile>(initial.user);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initial.selectedEventId
  );
  const [cart, setCart] = useState<CartSelection>(initial.cart);
  const [accessibleSeating, setAccessibleSeating] = useState<boolean>(
    initial.accessibleSeating
  );
  const [largePrint, setLargePrint] = useState<boolean>(initial.largePrint);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingCheckout, setPendingCheckout] = useState<boolean>(false);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        events,
        passes,
        orders,
        gates,
        accounts,
        user,
        selectedEventId,
        cart,
        accessibleSeating,
        largePrint,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    events,
    passes,
    orders,
    gates,
    accounts,
    user,
    selectedEventId,
    cart,
    accessibleSeating,
    largePrint,
  ]);

  useEffect(() => {
    if (largePrint) {
      document.documentElement.classList.add('large-print');
    } else {
      document.documentElement.classList.remove('large-print');
    }
  }, [largePrint]);

  const setRoute = (nextRoute: ViewRoute) => {
    if (nextRoute === 'checkout' && !user.signedIn) {
      setPendingCheckout(true);
      pushToast(
        'Sign In Required to Buy Tickets',
        'Please sign in or create an account before purchasing tickets.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if ((nextRoute === 'profile' || nextRoute === 'my-tickets') && !user.signedIn) {
      pushToast(
        'Sign In Required',
        'Please sign in to access your tickets and Face Pass.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (
      nextRoute === 'organizer' &&
      (!user.signedIn || (user.role !== 'organizer' && user.role !== 'admin'))
    ) {
      pushToast(
        'Organizer or Admin Access Required',
        'Please sign in with an Organizer or Admin account to open the portal.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setRouteState(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId) || events[0];
  }, [events, selectedEventId]);

  const pushToast = (
    title: string,
    description: string,
    tone: ToastMessage['tone'] = 'success'
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const selectEvent = (eventId: string, navigateToDetails = true) => {
    const found = events.find((e) => e.id === eventId);
    if (!found) return;
    setSelectedEventId(eventId);
    // Pre-populate 1 ticket in the first available tier if none of this event's tiers are in cart
    const hasExisting = found.tiers.some((t) => (cart[t.id] || 0) > 0);
    if (!hasExisting && found.tiers.length > 0) {
      setCart((prev) => ({
        ...prev,
        [found.tiers[0].id]: 2,
      }));
    }
    if (navigateToDetails) {
      setRoute('details');
    }
  };

  const setTierQuantity = (tierId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[tierId] || 0;
      const next = Math.max(0, Math.min(6, current + delta));
      return { ...prev, [tierId]: next };
    });
  };

  const setExactTierQuantity = (tierId: string, qty: number) => {
    setCart((prev) => ({
      ...prev,
      [tierId]: Math.max(0, Math.min(6, qty)),
    }));
  };

  const clearCartForEvent = () => {
    setCart((prev) => {
      const copy = { ...prev };
      selectedEvent.tiers.forEach((t) => {
        delete copy[t.id];
      });
      return copy;
    });
  };

  const toggleLargePrint = () => {
    setLargePrint((prev) => {
      const next = !prev;
      pushToast(
        next ? 'Large Print Mode Enabled' : 'Standard Text Size Restored',
        next
          ? 'Typography enlarged across all screens for easier reading.'
          : 'Returned to default reading scale.',
        'info'
      );
      return next;
    });
  };

  const completeFiatCheckout: TixChainContextValue['completeFiatCheckout'] = ({
    attendeeName,
    attendeeEmail,
    paymentSummary,
    holdTogether,
    guestName,
    guestEmail,
  }) => {
    if (!user.signedIn) {
      pushToast(
        'Sign In Required',
        'Please sign in before purchasing tickets.',
        'warning'
      );
      setPendingCheckout(true);
      setRouteState('auth');
      return [];
    }
    const event = selectedEvent;
    const newlyMinted: PassItem[] = [];
    let totalSubtotal = 0;
    const summaryParts: string[] = [];

    event.tiers.forEach((tier) => {
      const qty = cart[tier.id] || 0;
      if (qty > 0) {
        totalSubtotal += qty * tier.price;
        summaryParts.push(`${tier.name.split(' ')[0]} (x${qty})`);
        for (let i = 0; i < qty; i++) {
          const isSecondGuest = i > 0 && !holdTogether && guestName;
          const seq = Math.floor(10000 + Math.random() * 89999);
          const tokenNumber = `TX-${seq}-${attendeeName
            .slice(0, 3)
            .toUpperCase()}`;
          const seatLabel = `Row ${String.fromCharCode(65 + (i % 4))} · Spot ${
            12 + i
          }`;
          const genesisEvent = createChainEvent({
            tokenNumber,
            action: 'MINT',
            label: 'Genesis Pass Minted',
            actor: user.walletAddress,
            details: `${tier.name} (${seatLabel}) · $${tier.price.toFixed(
              2
            )} USD Fiat Settled`,
            previousHash: ethers.ZeroHash,
          });
          const chainHistory = [genesisEvent];
          if (isSecondGuest) {
            chainHistory.push(
              createChainEvent({
                tokenNumber,
                action: 'TRANSFER',
                label: 'Companion Pass Assigned',
                actor: `${attendeeName} -> ${guestName}`,
                details: `Zero-fee transfer to ${guestEmail || guestName}`,
                blockNumber: genesisEvent.blockNumber + 4,
                previousHash: genesisEvent.recordHash,
              })
            );
          }
          newlyMinted.push({
            id: `pass-${Date.now()}-${tier.id}-${i}`,
            tokenNumber,
            securityCode: `#${Math.floor(1000 + Math.random() * 8999)}-${event.title
              .slice(0, 3)
              .toUpperCase()}`,
            eventId: event.id,
            eventTitle: event.title,
            eventDate: `${event.dateLabel} · Doors ${event.doorsTime}`,
            venue: event.venue,
            gate: accessibleSeating ? 'Gate 4 (Accessible)' : 'Gate 2 (North)',
            section: tier.sectionLabel,
            tierName: tier.name,
            seatLabel,
            holderName: attendeeName,
            assignedGuestName: isSecondGuest ? guestName : undefined,
            assignedGuestEmail: isSecondGuest ? guestEmail : undefined,
            status:
              i > 0 && !holdTogether && !guestName
                ? 'Unassigned Guest'
                : 'Ready',
            facePassVerified: user.facePassEnrolled,
            accessibleRequired: accessibleSeating,
            polygonTxHash: genesisEvent.recordHash,
            chainHistory,
            pricePaid: tier.price,
            addedToWallet: false,
          });
        }
      }
    });

    if (newlyMinted.length === 0) return [];

    const totalAmount = totalSubtotal + 6;
    const initials = attendeeName
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      buyerName: attendeeName,
      initials,
      paymentRail: paymentSummary,
      tierSummary: summaryParts.join(', '),
      fiatAmount: totalAmount,
      mintHash: `0x${randomHex(22)}`,
      verificationStatus: 'Validated',
      timestamp: 'Just now',
      eventId: event.id,
    };

    setPasses((prev) => [...newlyMinted, ...prev]);
    setOrders((prev) => [newOrder, ...prev]);
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== event.id) return ev;
        const mintedQty = newlyMinted.length;
        return {
          ...ev,
          grossSettlement: ev.grossSettlement + totalAmount,
          totalIssued: ev.totalIssued + mintedQty,
          tiers: ev.tiers.map((t) => {
            const qty = cart[t.id] || 0;
            return qty > 0
              ? { ...t, sold: Math.min(t.cap, t.sold + qty) }
              : t;
          }),
        };
      })
    );

    if (attendeeEmail && attendeeEmail !== user.email) {
      setUser((prev) => ({ ...prev, email: attendeeEmail }));
    }

    return newlyMinted;
  };

  const appendPassChainEvent: TixChainContextValue['appendPassChainEvent'] = (
    passId,
    params
  ) => {
    setPasses((prev) =>
      prev.map((p) => {
        if (p.id !== passId) return p;
        const history = ensurePassChainHistory(p, user.walletAddress);
        const latest = history[history.length - 1];
        const nextEv = createChainEvent({
          tokenNumber: p.tokenNumber,
          action: params.action,
          label: params.label,
          actor: params.actor,
          details: params.details,
          blockNumber:
            params.blockNumber ?? (latest ? latest.blockNumber + 3 : 19488000),
          network: params.network || 'Polygon Amoy',
          previousHash: latest ? latest.recordHash : ethers.ZeroHash,
          txHash: params.txHash,
          signature: params.signature,
          onChainConfirmed: params.onChainConfirmed,
        });
        return {
          ...p,
          anchoredTxHash: params.setAnchoredTxHash || p.anchoredTxHash,
          polygonTxHash: params.setAnchoredTxHash || p.polygonTxHash,
          chainHistory: [...history, nextEv],
        };
      })
    );
  };

  const connectLiveWallet = async (): Promise<string | null> => {
    try {
      const connected = await connectBrowserWallet();
      setUser((prev) => ({
        ...prev,
        walletAddress: connected.address,
        walletLabel: `MetaMask (${connected.networkName})`,
      }));
      pushToast(
        'MetaMask Wallet Connected',
        `Linked ${connected.address.slice(0, 6)}...${connected.address.slice(-4)} on Chain ID ${connected.chainId}.`,
        'success'
      );
      return connected.address;
    } catch (err) {
      pushToast(
        'Wallet Connection Unavailable',
        err instanceof Error ? err.message : 'Unable to connect Web3 wallet.',
        'warning'
      );
      return null;
    }
  };

  const assignPassGuest = (
    passId: string,
    guestName: string,
    guestEmail: string
  ) => {
    setPasses((prev) =>
      prev.map((p) => {
        if (p.id !== passId) return p;
        const history = ensurePassChainHistory(p, user.walletAddress);
        const latest = history[history.length - 1];
        const nextEv = createChainEvent({
          tokenNumber: p.tokenNumber,
          action: 'TRANSFER',
          label: 'Zero-Fee Pass Transfer',
          actor: `${p.holderName} -> ${guestName}`,
          details: `Transferred to ${guestEmail} ($0.00 fee)`,
          blockNumber: latest ? latest.blockNumber + 5 : 19488010,
          previousHash: latest ? latest.recordHash : ethers.ZeroHash,
        });
        return {
          ...p,
          assignedGuestName: guestName,
          assignedGuestEmail: guestEmail,
          status: 'Transferred',
          chainHistory: [...history, nextEv],
        };
      })
    );
    pushToast(
      'Free Pass Transfer Sent',
      `${guestName} (${guestEmail}) received the official pass at $0.00 fee.`,
      'success'
    );
  };

  const markPassAddedToWallet = (passId: string) => {
    setPasses((prev) =>
      prev.map((p) => {
        if (p.id !== passId) return p;
        const history = ensurePassChainHistory(p, user.walletAddress);
        const latest = history[history.length - 1];
        const nextEv = createChainEvent({
          tokenNumber: p.tokenNumber,
          action: 'WALLET_SYNC',
          label: 'Mobile Wallet Enclave Synced',
          actor: user.walletAddress,
          details: 'Offline rotating QR & Face Pass token cached locally',
          blockNumber: latest ? latest.blockNumber + 2 : 19488015,
          previousHash: latest ? latest.recordHash : ethers.ZeroHash,
        });
        return {
          ...p,
          addedToWallet: true,
          chainHistory: p.addedToWallet ? history : [...history, nextEv],
        };
      })
    );
    pushToast(
      'Saved to Mobile Wallet',
      'Offline Face Pass & rotating QR token stored securely on your device.',
      'success'
    );
  };

  const markPassCheckedIn = (passId: string) => {
    const target = passes.find((p) => p.id === passId);
    setPasses((prev) =>
      prev.map((p) => {
        if (p.id !== passId) return p;
        const history = ensurePassChainHistory(p, user.walletAddress);
        const latest = history[history.length - 1];
        const nextEv = createChainEvent({
          tokenNumber: p.tokenNumber,
          action: 'CHECK_IN',
          label: 'Turnstile Face Pass Verified',
          actor: p.gate,
          details: `0.38s biometric turnstile entry at ${p.venue}`,
          blockNumber: latest ? latest.blockNumber + 12 : 19488050,
          previousHash: latest ? latest.recordHash : ethers.ZeroHash,
        });
        return {
          ...p,
          status: 'Checked In',
          chainHistory: p.status === 'Checked In' ? history : [...history, nextEv],
        };
      })
    );
    if (target && target.status !== 'Checked In') {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === target.eventId
            ? { ...ev, checkIns: ev.checkIns + 1 }
            : ev
        )
      );
    }
  };

  const resellPass: TixChainContextValue['resellPass'] = (
    passId,
    askingPrice
  ) => {
    const target = passes.find((p) => p.id === passId);
    if (!target) {
      return { ok: false, message: 'Pass not found.' };
    }
    const ev = events.find((e) => e.id === target.eventId);
    const capPct = ev?.resaleCapPercent ?? 10;
    const enforce = ev?.enforceCeiling ?? true;
    const maxAllowed =
      Math.round(target.pricePaid * (1 + capPct / 100) * 100) / 100;

    if (!Number.isFinite(askingPrice) || askingPrice < 1) {
      const msg = 'Enter a valid resale price of at least $1.00.';
      pushToast('Invalid Resale Price', msg, 'warning');
      return { ok: false, message: msg };
    }

    if (enforce && askingPrice > maxAllowed) {
      appendPassChainEvent(passId, {
        action: 'RESALE_BLOCKED',
        label: 'Anti-Scalp Smart Shield Blocked',
        actor: ev?.contractAddress || 'Smart Shield',
        details: `Rejected $${askingPrice.toFixed(2)} listing (exceeds +${capPct}% max $${maxAllowed.toFixed(2)})`,
      });
      if (ev) {
        setEvents((prev) =>
          prev.map((item) =>
            item.id === ev.id
              ? { ...item, scalperBlocked: item.scalperBlocked + 1 }
              : item
          )
        );
      }
      const msg = `Blocked by Anti-Scalp Smart Shield: $${askingPrice.toFixed(
        2
      )} exceeds the +${capPct}% cap ($${maxAllowed.toFixed(2)} max).`;
      pushToast('Anti-Scalp Cap Enforced', msg, 'warning');
      return { ok: false, message: msg };
    }

    setPasses((prev) => prev.filter((p) => p.id !== passId));
    const royalty = ev ? (askingPrice * ev.royaltyPercent) / 100 : 0;
    if (ev && royalty > 0) {
      setEvents((prev) =>
        prev.map((item) =>
          item.id === ev.id
            ? {
                ...item,
                grossSettlement: Math.round(item.grossSettlement + royalty),
              }
            : item
        )
      );
    }
    const msg = `Pass #${target.securityCode} sold to verified waitlist fan for $${askingPrice.toFixed(
      2
    )} USD.`;
    pushToast('Fair Resale Completed', msg, 'success');
    return { ok: true, message: msg };
  };

  const refundPass = (passId: string) => {
    const target = passes.find((p) => p.id === passId);
    if (!target) return;
    setPasses((prev) => prev.filter((p) => p.id !== passId));
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== target.eventId) return ev;
        return {
          ...ev,
          totalIssued: Math.max(0, ev.totalIssued - 1),
          grossSettlement: Math.max(0, ev.grossSettlement - target.pricePaid),
          tiers: ev.tiers.map((t) =>
            t.name === target.tierName
              ? { ...t, sold: Math.max(0, t.sold - 1) }
              : t
          ),
        };
      })
    );
    pushToast(
      '100% Face-Value Refund Issued',
      `$${target.pricePaid.toFixed(2)} USD refunded to your original payment method. Seat returned to fair inventory.`,
      'info'
    );
  };

  const enrollFacePass = (customHash?: string) => {
    const nextHash = customHash || `0x8f2d${randomHex(28)}3a99`;
    setUser((prev) => ({
      ...prev,
      facePassEnrolled: true,
      biometricHash: nextHash,
    }));
    setPasses((prev) =>
      prev.map((p) => ({ ...p, facePassVerified: true }))
    );
    pushToast(
      'Face Pass Geometry Updated',
      'Local enclave hash refreshed. Raw photo never leaves your device.',
      'success'
    );
  };

  const switchWalletSigner = () => {
    const suffix = randomHex(4);
    const nextAddress = `0x${randomHex(4).toUpperCase()}a39d8201Fb87C4910283B9C71A39D892${suffix}`;
    setUser((prev) => ({ ...prev, walletAddress: nextAddress }));
    pushToast(
      'Read-Only Signer Updated',
      `MetaMask attestation bound to ${nextAddress.slice(0, 6)}...${nextAddress.slice(-4)}.`,
      'info'
    );
  };

  const addSavedCard = (card: Omit<SavedCard, 'id' | 'isDefault'>) => {
    const newCard: SavedCard = {
      ...card,
      id: `card-${Date.now()}`,
      isDefault: false,
    };
    setUser((prev) => ({
      ...prev,
      savedCards: [...prev.savedCards, newCard],
    }));
    pushToast(
      'Fiat Card Tokenized',
      `${card.brand} ending in •••• ${card.last4} added to Stripe Vault.`,
      'success'
    );
  };

  const signInUser: TixChainContextValue['signInUser'] = ({
    name,
    email,
    role,
    facePassEnrolled,
  }) => {
    setUser((prev) => ({
      ...prev,
      name: name?.trim() || prev.name,
      email: email.trim() || prev.email,
      role,
      signedIn: true,
      facePassEnrolled: facePassEnrolled ?? prev.facePassEnrolled,
    }));
    const roleLabel =
      role === 'admin'
        ? 'Super Admin'
        : role === 'organizer'
        ? 'Organizer'
        : 'Customer';
    pushToast(
      `Signed In (${roleLabel})`,
      `Welcome back, ${name?.trim() || user.name}.`,
      'success'
    );
    if (role === 'organizer' || role === 'admin') {
      setPendingCheckout(false);
      setOrganizerSection('overview');
      setRouteState('organizer');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (pendingCheckout) {
      setPendingCheckout(false);
      setRouteState('checkout');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setRouteState('explore');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const signInWithCredentials: TixChainContextValue['signInWithCredentials'] = ({
    email,
    password,
    expectedRole,
  }) => {
    const normalizedEmail = email.trim().toLowerCase();
    const found = accounts.find(
      (a) => a.email.toLowerCase() === normalizedEmail && a.password === password
    );
    if (!found) {
      pushToast(
        'Invalid Email or Password',
        'Please check your email and password or select a demo account below.',
        'warning'
      );
      return false;
    }
    if (expectedRole && found.role !== expectedRole) {
      pushToast(
        'Account Role Mismatch',
        `This email belongs to a ${found.role} account. Switched portal automatically.`,
        'info'
      );
    }
    setUser((prev) => ({
      ...prev,
      name: found.name,
      email: found.email,
      memberId: found.memberId,
      role: found.role,
      signedIn: true,
    }));
    const roleLabel =
      found.role === 'admin'
        ? 'Admin'
        : found.role === 'organizer'
        ? 'Organizer'
        : 'Customer';
    pushToast(
      `Signed In as ${roleLabel}`,
      `Welcome back, ${found.name}.`,
      'success'
    );
    if (found.role === 'organizer' || found.role === 'admin') {
      setPendingCheckout(false);
      setOrganizerSection('overview');
      setRouteState('organizer');
    } else if (pendingCheckout) {
      setPendingCheckout(false);
      setRouteState('checkout');
    } else {
      setRouteState('explore');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  };

  const registerAccount: TixChainContextValue['registerAccount'] = ({
    name,
    email,
    password,
    role,
    facePassEnrolled,
  }) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
      pushToast(
        'Email Already Registered',
        'Please sign in with this email or use a different address.',
        'warning'
      );
      return false;
    }
    const memberId = `TC-${Math.floor(100000 + Math.random() * 899999)}`;
    const newAccount: AuthAccount = {
      id: `acc-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      memberId,
    };
    setAccounts((prev) => [...prev, newAccount]);
    setUser((prev) => ({
      ...prev,
      name: newAccount.name,
      email: newAccount.email,
      memberId: newAccount.memberId,
      role: newAccount.role,
      signedIn: true,
      facePassEnrolled,
    }));
    pushToast(
      'Account Created',
      `Registered ${newAccount.name} (${newAccount.email}).`,
      'success'
    );
    if (role === 'organizer' || role === 'admin') {
      setPendingCheckout(false);
      setOrganizerSection('overview');
      setRouteState('organizer');
    } else if (pendingCheckout) {
      setPendingCheckout(false);
      setRouteState('checkout');
    } else {
      setRouteState('explore');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return true;
  };

  const signOutUser = () => {
    setPendingCheckout(false);
    setUser((prev) => ({ ...prev, signedIn: false }));
    pushToast('Logged Out', 'You have been securely signed out.', 'info');
    setRouteState('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateEventTier: TixChainContextValue['updateEventTier'] = (
    eventId,
    tierId,
    updates
  ) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextTiers = ev.tiers.map((t) =>
          t.id === tierId ? { ...t, ...updates } : t
        );
        const totalCapacity = nextTiers.reduce((acc, t) => acc + t.cap, 0);
        return { ...ev, tiers: nextTiers, totalCapacity };
      })
    );
    pushToast(
      'Smart Tier Updated',
      'On-chain price cap and allocation saved immediately.',
      'success'
    );
  };

  const addEventTier: TixChainContextValue['addEventTier'] = (
    eventId,
    tier
  ) => {
    const newTier: TicketTier = {
      ...tier,
      id: `tier-${Date.now()}`,
      sold: 0,
      tokenId: `#0x${tier.code.toUpperCase().slice(0, 3)}${Math.floor(
        10 + Math.random() * 89
      )}`,
    };
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextTiers = [...ev.tiers, newTier];
        return {
          ...ev,
          tiers: nextTiers,
          totalCapacity: nextTiers.reduce((acc, t) => acc + t.cap, 0),
        };
      })
    );
    pushToast(
      'New Tier Minted',
      `${tier.name} ($${tier.price}) added to smart contract inventory.`,
      'success'
    );
  };

  const updateAntiScalpPolicy: TixChainContextValue['updateAntiScalpPolicy'] = (
    eventId,
    updates
  ) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === eventId ? { ...ev, ...updates } : ev))
    );
    pushToast(
      'Anti-Scalp Policy Synchronized',
      'Polygon L2 resale ceiling and royalty routing updated.',
      'success'
    );
  };

  const createNewEvent: TixChainContextValue['createNewEvent'] = ({
    title,
    subtitle,
    venue,
    city,
    dateLabel,
    doorsTime,
    performanceTime,
    category,
    headliner,
    imageUrl,
    facePassMandatory = true,
    tierName,
    tierPrice,
    tierCap,
    tiers,
    resaleCapPercent,
    royaltyPercent,
  }) => {
    const now = Date.now();
    const id = `evt-${now}`;

    const categoryDefaultImage: Record<EventItem['category'], string> = {
      'Music & Concerts': IMAGES.symphony,
      'Family & Kids': IMAGES.symphony,
      'Theater & Arts': IMAGES.jazz,
      'Sports & Games': IMAGES.soccer,
      'Festivals & Tech': IMAGES.techSummit,
    };

    const resolvedImage =
      imageUrl === 'none'
        ? undefined
        : imageUrl || categoryDefaultImage[category] || IMAGES.aura;

    const rawTiers =
      tiers && tiers.length > 0
        ? tiers
        : [
            {
              name: tierName || 'General Admission',
              price: tierPrice ?? 55,
              cap: tierCap ?? 500,
              sectionLabel: 'Main Section',
            },
          ];

    const tierColors: Array<TicketTier['color']> = [
      'primary',
      'secondary',
      'tertiary',
    ];

    const createdTiers: TicketTier[] = rawTiers.map((t, idx) => {
      const cleanName = t.name.trim() || `Tier ${idx + 1}`;
      const cleanCode =
        cleanName
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 3)
          .toUpperCase() || `T${idx + 1}`;
      const price = Math.max(1, Number(t.price) || 25);
      const cap = Math.max(1, Number(t.cap) || 100);
      return {
        id: `tier-${now}-${idx + 1}`,
        code: cleanCode,
        name: cleanName,
        description:
          idx === 0
            ? 'Official organizer face-value tier with zero hidden surcharges.'
            : 'Verified organizer tier protected by anti-scalp smart cap.',
        price,
        sold: 0,
        cap,
        tokenId: `#0x${randomHex(4).toUpperCase()}`,
        color: tierColors[idx % tierColors.length],
        perks: 'Verified Fair Price · Step-Free Gate Access',
        sectionLabel: t.sectionLabel?.trim() || cleanName,
        popular: idx === 0,
      };
    });

    const totalCapacity = createdTiers.reduce((acc, t) => acc + t.cap, 0);
    const resolvedHeadliner = headliner?.trim() || 'Verified Organizer Series';
    const headlinerInitials = resolvedHeadliner
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'VO';

    const newEvent: EventItem = {
      id,
      title: title.trim(),
      subtitle:
        subtitle?.trim() ||
        'Verified fair-priced community gathering protected by smart anti-scalp resale controls and instant fiat checkout.',
      category,
      dateLabel: dateLabel.trim() || 'Sat, Dec 20, 2025 · 7:30 PM',
      doorsTime: doorsTime?.trim() || '6:30 PM',
      performanceTime: performanceTime?.trim() || '7:30 PM – 10:30 PM',
      venue: venue.trim(),
      city: city.trim() || 'New York, NY',
      address: `${venue.trim()}, ${city.trim() || 'New York, NY'}`,
      imageUrl: resolvedImage,
      svgTheme: category === 'Theater & Arts' ? 'ballet' : 'family-fest',
      facePassMandatory,
      resaleCapPercent,
      royaltyPercent,
      enforceCeiling: true,
      contractAddress: `0x${randomHex(4).toUpperCase()}...${randomHex(4).toUpperCase()}`,
      grossSettlement: 0,
      totalIssued: 0,
      totalCapacity,
      checkIns: 0,
      scalperBlocked: 0,
      status: 'Active Sales',
      conductorOrHeadliner: resolvedHeadliner,
      lineup: [
        { name: resolvedHeadliner, role: 'Featured Program', initials: headlinerInitials },
        { name: 'Venue Concierge', role: 'Step-Free Assistance', initials: 'VC' },
        { name: 'Face Pass', role: facePassMandatory ? 'Mandatory Entry' : 'Express Entry', initials: 'FP' },
      ],
      tiers: createdTiers,
    };

    setEvents((prev) => [newEvent, ...prev]);
    setSelectedEventId(id);
    setCart((prev) => ({
      ...prev,
      [createdTiers[0].id]: Math.min(2, createdTiers[0].cap),
    }));
    setOrganizerSection('overview');
    pushToast(
      'Event Created & Published',
      `${newEvent.title} is now live in Explore Events and Organizer Portal.`,
      'success'
    );
    return newEvent;
  };

  const testGateTerminal = (gateId: string) => {
    const target = gates.find((g) => g.id === gateId);
    if (!target) return;
    setGates((prev) =>
      prev.map((g) =>
        g.id === gateId
          ? {
              ...g,
              lastHeartbeat: 'Just now',
              logs: [
                `[${new Date().toTimeString().slice(0, 8)}] Manual buzzer & optical solenoid test PASSED (38ms)`,
                ...g.logs.slice(0, 4),
              ],
            }
          : g
      )
    );
    pushToast(
      `${target.name} Buzzer & Optics OK`,
      'Solenoid latch cycled and 60 FPS NFC/QR engine responded in 38ms.',
      'success'
    );
  };

  const runFleetSelfTest = () => {
    const nowStr = new Date().toTimeString().slice(0, 8);
    setGates((prev) =>
      prev.map((g) => ({
        ...g,
        status: 'Online',
        lastHeartbeat: 'Just now',
        cachedHashes: selectedEvent.totalIssued,
        logs: [
          `[${nowStr}] Fleet self-test PASS · ${selectedEvent.totalIssued.toLocaleString()} hashes synced`,
          ...g.logs.slice(0, 4),
        ],
      }))
    );
    pushToast(
      'All 4 Turnstiles Verified Online',
      'Offline verification cache and optical readers passed fleet diagnostic.',
      'success'
    );
  };

  const settleEscrow = (eventId: string) => {
    const ev = events.find((e) => e.id === eventId);
    if (!ev) return;
    pushToast(
      'Intermediate Settlement Queued',
      `$${ev.grossSettlement.toLocaleString()}.00 USD routed to Stripe + QRIS Merchant T+1.`,
      'success'
    );
  };

  return (
    <TixChainContext.Provider
      value={{
        route,
        setRoute,
        organizerSection,
        setOrganizerSection,
        events,
        selectedEvent,
        selectEvent,
        cart,
        setTierQuantity,
        setExactTierQuantity,
        clearCartForEvent,
        accessibleSeating,
        setAccessibleSeating,
        largePrint,
        toggleLargePrint,
        passes,
        orders,
        gates,
        user,
        toasts,
        pushToast,
        dismissToast,
        completeFiatCheckout,
        assignPassGuest,
        markPassAddedToWallet,
        markPassCheckedIn,
        resellPass,
        refundPass,
        appendPassChainEvent,
        connectLiveWallet,
        enrollFacePass,
        switchWalletSigner,
        addSavedCard,
        accounts,
        signInWithCredentials,
        registerAccount,
        signInUser,
        signOutUser,
        updateEventTier,
        addEventTier,
        updateAntiScalpPolicy,
        createNewEvent,
        testGateTerminal,
        runFleetSelfTest,
        settleEscrow,
      }}
    >
      {children}
    </TixChainContext.Provider>
  );
}

export function useTixChain() {
  const ctx = useContext(TixChainContext);
  if (!ctx) {
    throw new Error('useTixChain must be used inside TixChainProvider');
  }
  return ctx;
}
