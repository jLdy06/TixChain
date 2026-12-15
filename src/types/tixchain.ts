export type ViewRoute =
  | 'explore'
  | 'details'
  | 'checkout'
  | 'my-tickets'
  | 'transactions'
  | 'profile'
  | 'organizer'
  | 'gate-staff'
  | 'auth';

export type EventCategory =
  | 'All'
  | 'Music & Concerts'
  | 'Family & Kids'
  | 'Theater & Arts'
  | 'Sports & Games'
  | 'Festivals & Tech';

export type PaymentMethod = 'cc' | 'qris' | 'bank';

export type UserRole = 'customer' | 'organizer' | 'gate_staff';

export type TicketStatus = 'Valid' | 'Used';

export interface AuthAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  walletAddress: string;
  faceEnrolled: boolean;
  faceTemplateRef?: string;
  avatarUrl?: string;
}

export interface TicketTier {
  id: string;
  code: string;
  name: string;
  description: string;
  price: number;
  sold: number;
  cap: number;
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
  venue: string;
  city: string;
  address: string;
  imageUrl?: string;
  svgTheme?: 'ballet' | 'family-fest';
  featured?: boolean;
  published: boolean;
  faceRequired: boolean;
  organizerEmail: string;
  totalIssued: number;
  totalCapacity: number;
  checkIns: number;
  grossSales: number;
  status: 'Published' | 'Draft';
  tiers: TicketTier[];
}

export interface PassItem {
  id: string;
  ticketId: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  venue: string;
  section: string;
  tierName: string;
  seatLabel: string;
  holderName: string;
  ownerEmail: string;
  ownerWallet: string;
  status: TicketStatus;
  pricePaid: number;
  txHash: string;
  transferredFrom?: string;
  usedAt?: string;
}

export interface TransactionRecord {
  id: string;
  userEmail: string;
  type: 'Purchase' | 'Transfer' | 'Check-In';
  ticketId: string;
  eventTitle: string;
  amountUsd: number;
  paymentMethod: string;
  txHash: string;
  timestamp: string;
  details: string;
}

export interface OrderRecord {
  id: string;
  buyerName: string;
  paymentMethod: string;
  tierSummary: string;
  amountUsd: number;
  txHash: string;
  timestamp: string;
  eventId: string;
}

export interface GateCheckInLog {
  id: string;
  ticketId: string;
  eventId: string;
  visitorName: string;
  result: 'Approved' | 'Rejected';
  reason: string;
  txHash?: string;
  timestamp: string;
}

export interface UserProfile {
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  signedIn: boolean;
  faceEnrolled: boolean;
  faceTemplateRef: string;
  walletAddress: string;
  walletLabel: string;
  avatarUrl: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  tone: 'success' | 'info' | 'warning';
}
