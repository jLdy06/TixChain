export type ViewRoute =
  | 'explore'
  | 'details'
  | 'checkout'
  | 'my-tickets'
  | 'profile'
  | 'organizer'
  | 'auth';

export type OrganizerSection =
  | 'overview'
  | 'gates'
  | 'tiers'
  | 'anti-scalp';

export type EventCategory =
  | 'All'
  | 'Music & Concerts'
  | 'Family & Kids'
  | 'Theater & Arts'
  | 'Sports & Games'
  | 'Festivals & Tech';

export type PaymentMethod = 'cc' | 'qris' | 'debit';

export type UserRole = 'attendee' | 'organizer' | 'admin';

export interface AuthAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  memberId: string;
}

export interface TicketTier {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  sold: number;
  cap: number;
  tokenId: string;
  color: 'primary' | 'secondary' | 'tertiary';
  perks: string;
  sectionLabel: string;
  popular?: boolean;
}

export interface EventItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<EventCategory, 'All'>;
  dateLabel: string;
  doorsTime: string;
  performanceTime: string;
  venue: string;
  city: string;
  address: string;
  imageUrl?: string;
  svgTheme?: 'ballet' | 'family-fest';
  featured?: boolean;
  facePassMandatory: boolean;
  resaleCapPercent: number;
  royaltyPercent: number;
  enforceCeiling: boolean;
  contractAddress: string;
  grossSettlement: number;
  totalIssued: number;
  totalCapacity: number;
  checkIns: number;
  scalperBlocked: number;
  status: 'Active Sales' | 'Selling Fast' | 'Limited Capacity' | 'Upcoming';
  conductorOrHeadliner: string;
  lineup: Array<{
    name: string;
    role: string;
    initials: string;
  }>;
  tiers: TicketTier[];
}

export type TicketChainAction =
  | 'MINT'
  | 'TRANSFER'
  | 'CHECK_IN'
  | 'WALLET_SYNC'
  | 'SIGNED_PROOF'
  | 'ONCHAIN_ANCHOR'
  | 'RESALE_BLOCKED';

export interface TicketChainEvent {
  id: string;
  action: TicketChainAction;
  label: string;
  actor: string;
  details: string;
  timestamp: string;
  blockNumber: number;
  network: 'Polygon Amoy' | 'Polygon PoS';
  previousHash: string;
  recordHash: string;
  txHash: string;
  signature?: string;
  onChainConfirmed?: boolean;
}

export interface PassItem {
  id: string;
  tokenNumber: string;
  securityCode: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  venue: string;
  gate: string;
  section: string;
  tierName: string;
  seatLabel: string;
  holderName: string;
  assignedGuestName?: string;
  assignedGuestEmail?: string;
  status: 'Ready' | 'Checked In' | 'Transferred' | 'Unassigned Guest';
  facePassVerified: boolean;
  accessibleRequired: boolean;
  polygonTxHash: string;
  anchoredTxHash?: string;
  chainHistory?: TicketChainEvent[];
  pricePaid: number;
  addedToWallet: boolean;
}

export interface OrderRecord {
  id: string;
  buyerName: string;
  initials: string;
  paymentRail: string;
  tierSummary: string;
  fiatAmount: number;
  mintHash: string;
  verificationStatus: 'Validated' | 'Pending';
  timestamp: string;
  eventId: string;
}

export interface GateTerminal {
  id: string;
  name: string;
  zone: string;
  status: 'Online' | 'Self-Testing' | 'Offline';
  fps: number;
  battery: number;
  mainsPowered?: boolean;
  cachedHashes: number;
  lastHeartbeat: string;
  logs: string[];
}

export interface SavedCard {
  id: string;
  brand: 'Visa' | 'Mastercard' | 'Amex';
  last4: string;
  expiry: string;
  isDefault: boolean;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  memberId: string;
  memberSince: string;
  role: UserRole;
  signedIn: boolean;
  facePassEnrolled: boolean;
  biometricHash: string;
  walletAddress: string;
  walletLabel: string;
  trustScore: number;
  avatarUrl: string;
  savedCards: SavedCard[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  tone: 'success' | 'info' | 'warning';
}
