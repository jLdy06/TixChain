import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ethers } from 'ethers';
import {
  DEMO_ACCOUNTS,
  IMAGES,
  INITIAL_EVENTS,
  INITIAL_ORDERS,
  INITIAL_PASSES,
  INITIAL_TRANSACTIONS,
  INITIAL_USER,
} from '../data/mockData';
import {
  createEventOnChain,
  markTicketUsedOnChain,
  mintTicketOnChain,
  transferTicketOnChain,
  verifyTicketOnChain,
  VerifiedTicketChainData,
} from '../services/blockchainTracker';
import {
  AuthAccount,
  EventItem,
  GateCheckInLog,
  OrderRecord,
  PassItem,
  PaymentMethod,
  TicketTier,
  ToastMessage,
  TransactionRecord,
  UserProfile,
  UserRole,
  ViewRoute,
} from '../types/tixchain';

const STORAGE_KEY = 'tixchain_app_state_v3';

interface CartSelection {
  [tierId: string]: number;
}

interface PersistedState {
  events: EventItem[];
  passes: PassItem[];
  transactions: TransactionRecord[];
  orders: OrderRecord[];
  gateLogs: GateCheckInLog[];
  accounts: AuthAccount[];
  user: UserProfile;
  selectedEventId: string;
  cart: CartSelection;
}

export interface GateVerificationResult {
  ticketId: string;
  existsOnChain: boolean;
  matchesSelectedEvent: boolean;
  onChainData: VerifiedTicketChainData;
  pass?: PassItem;
  holderName: string;
  faceEnrolled: boolean;
  faceTemplateRef?: string;
}

interface TixChainContextValue {
  route: ViewRoute;
  setRoute: (route: ViewRoute) => void;
  events: EventItem[];
  publishedEvents: EventItem[];
  selectedEvent: EventItem;
  selectEvent: (eventId: string, navigateToDetails?: boolean) => void;
  cart: CartSelection;
  setTierQuantity: (tierId: string, delta: number) => void;
  setExactTierQuantity: (tierId: string, qty: number) => void;
  clearCartForEvent: () => void;
  passes: PassItem[];
  allPasses: PassItem[];
  transactions: TransactionRecord[];
  orders: OrderRecord[];
  gateLogs: GateCheckInLog[];
  accounts: AuthAccount[];
  user: UserProfile;
  toasts: ToastMessage[];
  pushToast: (
    title: string,
    description: string,
    tone?: ToastMessage['tone']
  ) => void;
  dismissToast: (id: string) => void;
  completeCheckout: (params: {
    attendeeName: string;
    attendeeEmail: string;
    paymentMethod: PaymentMethod;
    paymentLabel: string;
  }) => Promise<PassItem[]>;
  transferTicket: (params: {
    passId: string;
    recipientName: string;
    recipientEmail: string;
    recipientWallet: string;
  }) => Promise<{ ok: boolean; message: string; txHash?: string }>;
  verifyGateEntry: (
    ticketId: string,
    eventId: string
  ) => Promise<GateVerificationResult>;
  completeGateCheckIn: (
    ticketId: string,
    eventId: string,
    visitorName: string
  ) => Promise<{ ok: boolean; message: string; txHash?: string }>;
  enrollFaceBiometric: (faceTemplateRef?: string) => void;
  signInWithCredentials: (params: {
    email: string;
    password: string;
  }) => boolean;
  quickDemoSignIn: (role: UserRole) => void;
  registerAccount: (params: {
    name: string;
    email: string;
    password: string;
    faceEnrolled: boolean;
  }) => boolean;
  updateProfile: (params: {
    avatarUrl: string;
    email: string;
    newPassword?: string;
    walletAddress: string;
  }) => { ok: boolean; message: string };
  signOutUser: () => void;
  createNewEvent: (params: {
    title: string;
    subtitle?: string;
    venue: string;
    city: string;
    dateLabel: string;
    doorsTime?: string;
    category: EventItem['category'];
    imageUrl?: string;
    faceRequired: boolean;
    tiers: Array<{
      name: string;
      price: number;
      cap: number;
      sectionLabel?: string;
    }>;
  }) => Promise<EventItem>;
  toggleEventPublish: (eventId: string) => void;
  updateEventTier: (
    eventId: string,
    tierId: string,
    updates: Partial<Pick<TicketTier, 'name' | 'price' | 'cap' | 'description'>>
  ) => void;
  addEventTier: (
    eventId: string,
    tier: Omit<TicketTier, 'id' | 'sold'>
  ) => void;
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
          transactions: parsed.transactions || INITIAL_TRANSACTIONS,
          orders: parsed.orders || INITIAL_ORDERS,
          gateLogs: parsed.gateLogs || [],
          accounts: parsed.accounts || DEMO_ACCOUNTS,
          user: parsed.user,
          selectedEventId: parsed.selectedEventId || INITIAL_EVENTS[0].id,
          cart: parsed.cart || { 'tier-lawn': 1 },
        };
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return {
    events: INITIAL_EVENTS,
    passes: INITIAL_PASSES,
    transactions: INITIAL_TRANSACTIONS,
    orders: INITIAL_ORDERS,
    gateLogs: [],
    accounts: DEMO_ACCOUNTS,
    user: INITIAL_USER,
    selectedEventId: INITIAL_EVENTS[0].id,
    cart: { 'tier-lawn': 1 },
  };
}

export function TixChainProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);
  const [route, setRouteState] = useState<ViewRoute>('explore');

  const [events, setEvents] = useState<EventItem[]>(initial.events);
  const [allPasses, setAllPasses] = useState<PassItem[]>(initial.passes);
  const [allTransactions, setAllTransactions] = useState<TransactionRecord[]>(
    initial.transactions
  );
  const [orders, setOrders] = useState<OrderRecord[]>(initial.orders);
  const [gateLogs, setGateLogs] = useState<GateCheckInLog[]>(initial.gateLogs);
  const [accounts, setAccounts] = useState<AuthAccount[]>(initial.accounts);
  const [user, setUser] = useState<UserProfile>(initial.user);
  const [selectedEventId, setSelectedEventId] = useState<string>(
    initial.selectedEventId
  );
  const [cart, setCart] = useState<CartSelection>(initial.cart);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [pendingCheckout, setPendingCheckout] = useState(false);

  const publishedEvents = useMemo(
    () => events.filter((e) => e.published),
    [events]
  );

  const passes = useMemo(() => {
    if (!user.signedIn) return [];
    const emailKey = user.email.trim().toLowerCase();
    return allPasses.filter(
      (p) => p.ownerEmail.trim().toLowerCase() === emailKey
    );
  }, [allPasses, user.signedIn, user.email]);

  const transactions = useMemo(() => {
    if (!user.signedIn) return [];
    const emailKey = user.email.trim().toLowerCase();
    return allTransactions.filter(
      (tx) => tx.userEmail.trim().toLowerCase() === emailKey
    );
  }, [allTransactions, user.signedIn, user.email]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        events,
        passes: allPasses,
        transactions: allTransactions,
        orders,
        gateLogs,
        accounts,
        user,
        selectedEventId,
        cart,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    events,
    allPasses,
    allTransactions,
    orders,
    gateLogs,
    accounts,
    user,
    selectedEventId,
    cart,
  ]);

  const pushToast = (
    title: string,
    description: string,
    tone: ToastMessage['tone'] = 'success'
  ) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, description, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setRoute = (nextRoute: ViewRoute) => {
    if (nextRoute === 'checkout' && !user.signedIn) {
      setPendingCheckout(true);
      pushToast(
        'Sign In Required',
        'Please sign in before completing ticket checkout.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      (nextRoute === 'profile' ||
        nextRoute === 'my-tickets' ||
        nextRoute === 'transactions') &&
      !user.signedIn
    ) {
      pushToast(
        'Sign In Required',
        'Please sign in to view your tickets and account.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      nextRoute === 'organizer' &&
      (!user.signedIn || user.role !== 'organizer')
    ) {
      pushToast(
        'Event Organizer Access Only',
        'Sign in with an Event Organizer account to manage events.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      nextRoute === 'gate-staff' &&
      (!user.signedIn || user.role !== 'gate_staff')
    ) {
      pushToast(
        'Gate Staff Access Only',
        'Sign in with a Gate Staff account to verify tickets at the gate.',
        'warning'
      );
      setRouteState('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (
      user.signedIn &&
      user.role === 'gate_staff' &&
      (nextRoute === 'explore' ||
        nextRoute === 'details' ||
        nextRoute === 'checkout')
    ) {
      setRouteState('gate-staff');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setRouteState(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedEvent = useMemo(() => {
    return events.find((e) => e.id === selectedEventId) || events[0];
  }, [events, selectedEventId]);

  const selectEvent = (eventId: string, navigateToDetails = true) => {
    const found = events.find((e) => e.id === eventId);
    if (!found) return;
    setSelectedEventId(eventId);
    const hasExisting = found.tiers.some((t) => (cart[t.id] || 0) > 0);
    if (!hasExisting && found.tiers.length > 0) {
      setCart((prev) => ({
        ...prev,
        [found.tiers[0].id]: 1,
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

  const completeCheckout: TixChainContextValue['completeCheckout'] = async ({
    attendeeName,
    attendeeEmail,
    paymentLabel,
  }) => {
    if (!user.signedIn) {
      setPendingCheckout(true);
      setRouteState('auth');
      return [];
    }

    const event = selectedEvent;
    const newlyMinted: PassItem[] = [];
    const newTxRecords: TransactionRecord[] = [];
    let totalSubtotal = 0;
    const summaryParts: string[] = [];
    const timestamp = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    for (const tier of event.tiers) {
      const qty = cart[tier.id] || 0;
      if (qty <= 0) continue;
      totalSubtotal += qty * tier.price;
      summaryParts.push(`${tier.name} (x${qty})`);

      for (let i = 0; i < qty; i++) {
        const seq = Math.floor(10000 + Math.random() * 89999);
        const ticketId = `TX-${seq}-${attendeeName
          .replace(/[^A-Za-z]/g, '')
          .slice(0, 3)
          .toUpperCase() || 'USR'}`;
        const seatLabel = `Row ${String.fromCharCode(65 + (i % 4))} · Seat ${
          10 + i
        }`;

        let txHash = '';
        let ownerWallet = user.walletAddress;

        try {
          const minted = await mintTicketOnChain({
            ticketId,
            eventId: event.id,
            ticketType: tier.name,
            faceValueUsd: tier.price,
          });
          txHash = minted.txHash;
          ownerWallet = minted.owner;
        } catch (err) {
          pushToast(
            'Blockchain Mint Failed',
            err instanceof Error ? err.message : 'Unable to mint ticket.',
            'warning'
          );
          return [];
        }

        newlyMinted.push({
          id: `pass-${Date.now()}-${tier.id}-${i}`,
          ticketId,
          eventId: event.id,
          eventTitle: event.title,
          eventDate: `${event.dateLabel} · Doors ${event.doorsTime}`,
          venue: event.venue,
          section: tier.sectionLabel,
          tierName: tier.name,
          seatLabel,
          holderName: attendeeName,
          ownerEmail: attendeeEmail.trim().toLowerCase(),
          ownerWallet,
          status: 'Valid',
          pricePaid: tier.price,
          txHash,
        });

        newTxRecords.push({
          id: `tx-${Date.now()}-${i}-${seq}`,
          userEmail: attendeeEmail.trim().toLowerCase(),
          type: 'Purchase',
          ticketId,
          eventTitle: event.title,
          amountUsd: tier.price,
          paymentMethod: paymentLabel,
          txHash,
          timestamp,
          details: `${tier.name} (${seatLabel}) · Minted on TixChainTicket contract`,
        });
      }
    }

    if (newlyMinted.length === 0) return [];

    const newOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      buyerName: attendeeName,
      paymentMethod: paymentLabel,
      tierSummary: summaryParts.join(', '),
      amountUsd: totalSubtotal,
      txHash: newlyMinted[0].txHash,
      timestamp,
      eventId: event.id,
    };

    setAllPasses((prev) => [...newlyMinted, ...prev]);
    setAllTransactions((prev) => [...newTxRecords, ...prev]);
    setOrders((prev) => [newOrder, ...prev]);
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== event.id) return ev;
        return {
          ...ev,
          grossSales: ev.grossSales + totalSubtotal,
          totalIssued: ev.totalIssued + newlyMinted.length,
          tiers: ev.tiers.map((t) => {
            const qty = cart[t.id] || 0;
            return qty > 0
              ? { ...t, sold: Math.min(t.cap, t.sold + qty) }
              : t;
          }),
        };
      })
    );
    clearCartForEvent();

    return newlyMinted;
  };

  const transferTicket: TixChainContextValue['transferTicket'] = async ({
    passId,
    recipientName,
    recipientEmail,
    recipientWallet,
  }) => {
    const pass = allPasses.find((p) => p.id === passId);
    if (!pass) {
      return { ok: false, message: 'Ticket not found.' };
    }
    if (pass.status === 'Used') {
      const msg = 'Used tickets cannot be transferred.';
      pushToast('Transfer Rejected', msg, 'warning');
      return { ok: false, message: msg };
    }
    if (!ethers.isAddress(recipientWallet.trim())) {
      const msg = 'Enter a valid recipient wallet address (0x...).';
      pushToast('Invalid Wallet Address', msg, 'warning');
      return { ok: false, message: msg };
    }

    try {
      const res = await transferTicketOnChain({
        ticketId: pass.ticketId,
        toAddress: recipientWallet.trim(),
      });

      const cleanRecipientEmail = recipientEmail.trim().toLowerCase();
      const timestamp = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      setAllPasses((prev) =>
        prev.map((p) =>
          p.id === passId
            ? {
                ...p,
                holderName: recipientName.trim(),
                ownerEmail: cleanRecipientEmail,
                ownerWallet: ethers.getAddress(recipientWallet.trim()),
                txHash: res.txHash,
                transferredFrom: pass.ownerEmail,
              }
            : p
        )
      );

      setAllTransactions((prev) => [
        {
          id: `tx-xfer-out-${Date.now()}`,
          userEmail: pass.ownerEmail,
          type: 'Transfer',
          ticketId: pass.ticketId,
          eventTitle: pass.eventTitle,
          amountUsd: 0,
          paymentMethod: 'Smart Contract Transfer',
          txHash: res.txHash,
          timestamp,
          details: `Transferred to ${recipientName.trim()} (${cleanRecipientEmail})`,
        },
        {
          id: `tx-xfer-in-${Date.now() + 1}`,
          userEmail: cleanRecipientEmail,
          type: 'Transfer',
          ticketId: pass.ticketId,
          eventTitle: pass.eventTitle,
          amountUsd: 0,
          paymentMethod: 'Smart Contract Transfer',
          txHash: res.txHash,
          timestamp,
          details: `Received from ${pass.holderName}`,
        },
        ...prev,
      ]);

      const okMsg = `Ticket ${pass.ticketId} transferred to ${recipientName.trim()} on-chain.`;
      pushToast('Ticket Transferred', okMsg, 'success');
      return { ok: true, message: okMsg, txHash: res.txHash };
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Transfer rejected by smart contract.';
      pushToast('Smart Contract Blocked Transfer', msg, 'warning');
      return { ok: false, message: msg };
    }
  };

  const verifyGateEntry: TixChainContextValue['verifyGateEntry'] = async (
    ticketId,
    eventId
  ) => {
    const cleanId = ticketId.trim();
    const onChainData = await verifyTicketOnChain(cleanId);
    const matchedPass = allPasses.find(
      (p) => p.ticketId.toLowerCase() === cleanId.toLowerCase()
    );
    const ownerAcct = matchedPass
      ? accounts.find(
          (a) =>
            a.email.toLowerCase() === matchedPass.ownerEmail.toLowerCase()
        )
      : undefined;

    const matchesSelectedEvent =
      onChainData.exists && onChainData.eventId === eventId;

    return {
      ticketId: cleanId,
      existsOnChain: onChainData.exists,
      matchesSelectedEvent,
      onChainData,
      pass: matchedPass,
      holderName: matchedPass?.holderName || 'Unregistered Holder',
      faceEnrolled: ownerAcct?.faceEnrolled ?? false,
      faceTemplateRef: ownerAcct?.faceTemplateRef,
    };
  };

  const completeGateCheckIn: TixChainContextValue['completeGateCheckIn'] =
    async (ticketId, eventId, visitorName) => {
      const cleanId = ticketId.trim();
      const timestamp = new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      try {
        const res = await markTicketUsedOnChain(cleanId);

        const targetPass = allPasses.find(
          (p) => p.ticketId.toLowerCase() === cleanId.toLowerCase()
        );

        setAllPasses((prev) =>
          prev.map((p) =>
            p.ticketId.toLowerCase() === cleanId.toLowerCase()
              ? { ...p, status: 'Used', usedAt: timestamp, txHash: res.txHash }
              : p
          )
        );

        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === eventId ? { ...ev, checkIns: ev.checkIns + 1 } : ev
          )
        );

        if (targetPass) {
          setAllTransactions((prev) => [
            {
              id: `tx-checkin-${Date.now()}`,
              userEmail: targetPass.ownerEmail,
              type: 'Check-In',
              ticketId: cleanId,
              eventTitle: targetPass.eventTitle,
              amountUsd: 0,
              paymentMethod: 'Gate Verification',
              txHash: res.txHash,
              timestamp,
              details: 'Ticket marked Used on TixChainTicket smart contract',
            },
            ...prev,
          ]);
        }

        setGateLogs((prev) => [
          {
            id: `gate-${Date.now()}`,
            ticketId: cleanId,
            eventId,
            visitorName,
            result: 'Approved',
            reason: 'On-chain status Valid + face verified -> marked Used',
            txHash: res.txHash,
            timestamp,
          },
          ...prev,
        ]);

        const msg = `Check-in complete. Ticket ${cleanId} is now permanently marked Used.`;
        pushToast('Gate Entry Approved', msg, 'success');
        return { ok: true, message: msg, txHash: res.txHash };
      } catch (err) {
        const reason =
          err instanceof Error ? err.message : 'Check-in rejected.';
        setGateLogs((prev) => [
          {
            id: `gate-${Date.now()}`,
            ticketId: cleanId,
            eventId,
            visitorName,
            result: 'Rejected',
            reason,
            timestamp,
          },
          ...prev,
        ]);
        pushToast('Entry Rejected', reason, 'warning');
        return { ok: false, message: reason };
      }
    };

  const enrollFaceBiometric = (faceTemplateRef?: string) => {
    const ref =
      faceTemplateRef ||
      `offchain-face-${user.email.split('@')[0]}-${Date.now().toString(36)}`;
    setUser((prev) => ({
      ...prev,
      faceEnrolled: true,
      faceTemplateRef: ref,
    }));
    setAccounts((prev) =>
      prev.map((a) =>
        a.email.toLowerCase() === user.email.toLowerCase()
          ? { ...a, faceEnrolled: true, faceTemplateRef: ref }
          : a
      )
    );
    pushToast(
      'Facial Profile Saved Off-Chain',
      'Your encrypted facial reference is saved off-chain for gate check-in.',
      'success'
    );
  };

  const applySignedInAccount = (account: AuthAccount) => {
    const isSeedCustomer =
      account.email.toLowerCase() === INITIAL_USER.email.toLowerCase();
    setUser({
      name: account.name,
      email: account.email,
      phone: isSeedCustomer ? INITIAL_USER.phone : '',
      role: account.role,
      signedIn: true,
      faceEnrolled: account.faceEnrolled,
      faceTemplateRef: account.faceTemplateRef || '',
      walletAddress: account.walletAddress,
      walletLabel: 'Built-in Local Testnet Wallet',
      avatarUrl: account.avatarUrl || IMAGES.avatarAlex,
    });

    if (account.role === 'organizer') {
      setPendingCheckout(false);
      setRouteState('organizer');
    } else if (account.role === 'gate_staff') {
      setPendingCheckout(false);
      setRouteState('gate-staff');
    } else if (pendingCheckout) {
      setPendingCheckout(false);
      setRouteState('checkout');
    } else {
      setRouteState('explore');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const signInWithCredentials: TixChainContextValue['signInWithCredentials'] = ({
    email,
    password,
  }) => {
    if (user.signedIn) {
      pushToast(
        'Already Signed In',
        'Please sign out first before signing into another account.',
        'warning'
      );
      return false;
    }
    const normalized = email.trim().toLowerCase();
    const found = accounts.find(
      (a) => a.email.toLowerCase() === normalized && a.password === password
    );
    if (!found) {
      pushToast(
        'Invalid Credentials',
        'Check your email and password or pick one of the demo roles below.',
        'warning'
      );
      return false;
    }
    applySignedInAccount(found);
    pushToast('Signed In', `Welcome back, ${found.name}.`, 'success');
    return true;
  };

  const quickDemoSignIn = (role: UserRole) => {
    if (user.signedIn) {
      pushToast(
        'Already Signed In',
        'Please sign out first to switch accounts.',
        'warning'
      );
      return;
    }
    const found = accounts.find((a) => a.role === role);
    if (!found) return;
    applySignedInAccount(found);
    const label =
      role === 'organizer'
        ? 'Event Organizer'
        : role === 'gate_staff'
        ? 'Gate Staff'
        : 'Customer';
    pushToast(`Signed In (${label})`, `Active account: ${found.name}`, 'success');
  };

  const registerAccount: TixChainContextValue['registerAccount'] = ({
    name,
    email,
    password,
    faceEnrolled,
  }) => {
    if (user.signedIn) {
      pushToast(
        'Already Signed In',
        'Please sign out first before registering a new account.',
        'warning'
      );
      return false;
    }
    const normalized = email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === normalized)) {
      pushToast(
        'Email Already Registered',
        'Please sign in with this email or use another address.',
        'warning'
      );
      return false;
    }
    const wallet = ethers.Wallet.createRandom();
    const newAccount: AuthAccount = {
      id: `acc-${Date.now()}`,
      name: name.trim(),
      email: normalized,
      password,
      role: 'customer',
      walletAddress: wallet.address,
      faceEnrolled,
      faceTemplateRef: faceEnrolled
        ? `offchain-face-${Date.now().toString(36)}`
        : undefined,
    };
    setAccounts((prev) => [...prev, newAccount]);
    applySignedInAccount(newAccount);
    pushToast(
      'Account Created',
      `Welcome, ${newAccount.name}!`,
      'success'
    );
    return true;
  };

  const updateProfile: TixChainContextValue['updateProfile'] = ({
    avatarUrl,
    email,
    newPassword,
    walletAddress,
  }) => {
    const oldEmailKey = user.email.trim().toLowerCase();
    const nextEmail = email.trim().toLowerCase();
    if (!nextEmail || !nextEmail.includes('@')) {
      return { ok: false, message: 'Enter a valid email address.' };
    }
    if (
      nextEmail !== oldEmailKey &&
      accounts.some((a) => a.email.trim().toLowerCase() === nextEmail)
    ) {
      return {
        ok: false,
        message: 'That email address is already used by another account.',
      };
    }

    const trimmedPassword = newPassword?.trim() || '';
    if (trimmedPassword && trimmedPassword.length < 6) {
      return {
        ok: false,
        message: 'New password must be at least 6 characters.',
      };
    }

    const rawWallet = walletAddress.trim();
    if (!ethers.isAddress(rawWallet)) {
      return {
        ok: false,
        message: 'Enter a valid wallet address starting with 0x.',
      };
    }
    const normalizedWallet = ethers.getAddress(rawWallet);
    const nextAvatar = avatarUrl.trim() || IMAGES.avatarAlex;

    setUser((prev) => ({
      ...prev,
      email: nextEmail,
      walletAddress: normalizedWallet,
      avatarUrl: nextAvatar,
    }));

    setAccounts((prev) =>
      prev.map((a) =>
        a.email.trim().toLowerCase() === oldEmailKey
          ? {
              ...a,
              email: nextEmail,
              walletAddress: normalizedWallet,
              avatarUrl: nextAvatar,
              ...(trimmedPassword ? { password: trimmedPassword } : {}),
            }
          : a
      )
    );

    if (nextEmail !== oldEmailKey) {
      setAllPasses((prev) =>
        prev.map((p) =>
          p.ownerEmail.trim().toLowerCase() === oldEmailKey
            ? { ...p, ownerEmail: nextEmail }
            : p
        )
      );
      setAllTransactions((prev) =>
        prev.map((tx) =>
          tx.userEmail.trim().toLowerCase() === oldEmailKey
            ? { ...tx, userEmail: nextEmail }
            : tx
        )
      );
    }

    const okMsg = 'Your profile picture, email, password, and wallet have been updated.';
    pushToast('Profile Updated', okMsg, 'success');
    return { ok: true, message: okMsg };
  };

  const signOutUser = () => {
    setPendingCheckout(false);
    setUser((prev) => ({ ...prev, signedIn: false }));
    setRouteState('auth');
    pushToast('Signed Out', 'You have been signed out.', 'info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const createNewEvent: TixChainContextValue['createNewEvent'] = async ({
    title,
    subtitle,
    venue,
    city,
    dateLabel,
    doorsTime,
    category,
    imageUrl,
    faceRequired,
    tiers,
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

    const createdTiers: TicketTier[] = tiers.map((t, idx) => {
      const cleanName = t.name.trim() || `Tier ${idx + 1}`;
      const cleanCode =
        cleanName
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 3)
          .toUpperCase() || `T${idx + 1}`;
      return {
        id: `tier-${now}-${idx + 1}`,
        code: cleanCode,
        name: cleanName,
        description: 'Official organizer ticket tier.',
        price: Math.max(1, Number(t.price) || 25),
        sold: 0,
        cap: Math.max(1, Number(t.cap) || 100),
        sectionLabel: t.sectionLabel?.trim() || cleanName,
        popular: idx === 0,
      };
    });

    const totalCapacity = createdTiers.reduce((acc, t) => acc + t.cap, 0);

    try {
      await createEventOnChain({ eventId: id });
    } catch (err) {
      pushToast(
        'Contract Registration Warning',
        err instanceof Error ? err.message : 'Event saved off-chain only.',
        'warning'
      );
    }

    const newEvent: EventItem = {
      id,
      title: title.trim(),
      subtitle:
        subtitle?.trim() ||
        'Verified event backed by TixChain smart contract ticketing.',
      category,
      dateLabel: dateLabel.trim() || 'Sat, Dec 20, 2025 · 7:30 PM',
      doorsTime: doorsTime?.trim() || '6:30 PM',
      venue: venue.trim(),
      city: city.trim() || 'New York, NY',
      address: `${venue.trim()}, ${city.trim() || 'New York, NY'}`,
      imageUrl: resolvedImage,
      svgTheme: category === 'Theater & Arts' ? 'ballet' : 'family-fest',
      published: true,
      faceRequired,
      organizerEmail: user.email,
      totalIssued: 0,
      totalCapacity,
      checkIns: 0,
      grossSales: 0,
      status: 'Published',
      tiers: createdTiers,
    };

    setEvents((prev) => [newEvent, ...prev]);
    setSelectedEventId(id);
    pushToast(
      'Event Published On-Chain',
      `${newEvent.title} is live in Explore Events and registered on TixChainTicket.`,
      'success'
    );
    return newEvent;
  };

  const toggleEventPublish = (eventId: string) => {
    setEvents((prev) =>
      prev.map((ev) => {
        if (ev.id !== eventId) return ev;
        const nextPub = !ev.published;
        return {
          ...ev,
          published: nextPub,
          status: nextPub ? 'Published' : 'Draft',
        };
      })
    );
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
        return {
          ...ev,
          tiers: nextTiers,
          totalCapacity: nextTiers.reduce((acc, t) => acc + t.cap, 0),
        };
      })
    );
    pushToast('Ticket Tier Updated', 'Price and quota updated.', 'success');
  };

  const addEventTier: TixChainContextValue['addEventTier'] = (
    eventId,
    tier
  ) => {
    const newTier: TicketTier = {
      ...tier,
      id: `tier-${Date.now()}`,
      sold: 0,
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
    pushToast('Ticket Tier Added', `${tier.name} added to event.`, 'success');
  };

  return (
    <TixChainContext.Provider
      value={{
        route,
        setRoute,
        events,
        publishedEvents,
        selectedEvent,
        selectEvent,
        cart,
        setTierQuantity,
        setExactTierQuantity,
        clearCartForEvent,
        passes,
        allPasses,
        transactions,
        orders,
        gateLogs,
        accounts,
        user,
        toasts,
        pushToast,
        dismissToast,
        completeCheckout,
        transferTicket,
        verifyGateEntry,
        completeGateCheckIn,
        enrollFaceBiometric,
        signInWithCredentials,
        quickDemoSignIn,
        registerAccount,
        updateProfile,
        signOutUser,
        createNewEvent,
        toggleEventPublish,
        updateEventTier,
        addEventTier,
      }}
    >
      {children}
    </TixChainContext.Provider>
  );
}

export function useTixChain(): TixChainContextValue {
  const ctx = useContext(TixChainContext);
  if (!ctx) {
    throw new Error('useTixChain must be used inside TixChainProvider');
  }
  return ctx;
}
