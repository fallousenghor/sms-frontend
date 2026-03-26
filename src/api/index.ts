import api from './client';
import type {
  AuthResponse, User, Client, ClientStats, Group,
  Campaign, DeliveryReport, CampaignStats,
  ApiResponse, PaginatedResponse,
} from '../types';

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email: string, password: string) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', { email, password }),

  register: (name: string, email: string, password: string) =>
    api.post<ApiResponse<AuthResponse>>('/auth/register', { name, email, password }),

  getProfile: () =>
    api.get<ApiResponse<User>>('/auth/profile'),
};

// ── Clients ───────────────────────────────────────────────────────────────────
export const clientsApi = {
  getAll: (params?: {
    search?: string;
    groupId?: string;
    tags?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }) => api.get<PaginatedResponse<Client>>('/clients', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Client>>(`/clients/${id}`),

  create: (data: { firstName: string; lastName: string; phone: string; email?: string; tags?: string[]; groupIds?: string[] }) =>
    api.post<ApiResponse<Client>>('/clients', data),

  update: (id: string, data: Partial<Client>) =>
    api.put<ApiResponse<Client>>(`/clients/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/clients/${id}`),

  getStats: () =>
    api.get<ApiResponse<ClientStats>>('/clients/stats'),

  exportExcel: () =>
    api.get('/clients/export', { responseType: 'blob' }),

  importExcel: (file: File, groupId?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (groupId) form.append('groupId', groupId);
    return api.post<ApiResponse<{ success: number; failed: number; errors: { row: number; phone: string; error: string }[] }>>('/clients/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  addToGroup: (clientId: string, groupId: string) =>
    api.post<ApiResponse<null>>(`/clients/${clientId}/groups/${groupId}`),

  removeFromGroup: (clientId: string, groupId: string) =>
    api.delete<ApiResponse<null>>(`/clients/${clientId}/groups/${groupId}`),
};

// ── Groups ────────────────────────────────────────────────────────────────────
export const groupsApi = {
  getAll: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Group>>('/groups', { params }),

  getById: (id: string) =>
    api.get<ApiResponse<Group & { clients: { client: Client }[] }>>(`/groups/${id}`),

  create: (data: { name: string; description?: string; color?: string }) =>
    api.post<ApiResponse<Group>>('/groups', data),

  update: (id: string, data: Partial<Group>) =>
    api.put<ApiResponse<Group>>(`/groups/${id}`, data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/groups/${id}`),

  getClients: (id: string, params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Client>>(`/groups/${id}/clients`, { params }),
};

// ── SMS / Campaigns ───────────────────────────────────────────────────────────
export const smsApi = {
  sendSingle: (phone: string, message: string) =>
    api.post<ApiResponse<{ phone: string; status: string; sid: string }>>('/sms/send', { phone, message }),

  createCampaign: (data: {
    message: string;
    campaignName?: string;
    sendToAll?: boolean;
    groupId?: string;
    clientIds?: string[];
    scheduledAt?: string;
  }) => api.post<ApiResponse<{ campaign: Campaign; dispatched: boolean }>>('/sms/campaigns', data),

  getCampaigns: (params?: { status?: string; page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Campaign>>('/sms/campaigns', { params }),

  getCampaignById: (id: string) =>
    api.get<ApiResponse<Campaign & { smsLogs: [] }>>(`/sms/campaigns/${id}`),

  cancelCampaign: (id: string) =>
    api.patch<ApiResponse<Campaign>>(`/sms/campaigns/${id}/cancel`),

  getDeliveryReport: (id: string) =>
    api.get<ApiResponse<DeliveryReport>>(`/sms/campaigns/${id}/report`),

  getStats: () =>
    api.get<ApiResponse<CampaignStats>>('/sms/stats'),
};
