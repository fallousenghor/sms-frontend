// ── Auth ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ── Clients ───────────────────────────────────────────────────────────────────
export interface Client {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  groups: { clientId: string; groupId: string; group: Group }[];
}

export interface ClientStats {
  total: number;
  active: number;
  inactive: number;
  byGroup: { id: string; name: string; color: string; _count: { clients: number } }[];
}

// ── Groups ────────────────────────────────────────────────────────────────────
export interface Group {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: string;
  _count?: { clients: number };
}

// ── SMS / Campaigns ───────────────────────────────────────────────────────────
export type CampaignStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type SmsStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED' | 'UNDELIVERED';

export interface Campaign {
  id: string;
  name: string;
  message: string;
  status: CampaignStatus;
  totalCount: number;
  sentCount: number;
  failedCount: number;
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  group?: Group;
  _count?: { smsLogs: number };
}

export interface SmsLog {
  id: string;
  status: SmsStatus;
  twilioSid?: string;
  errorCode?: string;
  errorMessage?: string;
  sentAt?: string;
  createdAt: string;
  client: Pick<Client, 'id' | 'firstName' | 'lastName' | 'phone'>;
}

export interface DeliveryReport {
  campaign: Campaign;
  byStatus: Record<string, number>;
  logs: SmsLog[];
}

export interface CampaignStats {
  total: number;
  byStatus: { status: CampaignStatus; _count: { status: number }; _sum: { sentCount: number; failedCount: number; totalCount: number } }[];
  recent: Campaign[];
}

// ── API ───────────────────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}
