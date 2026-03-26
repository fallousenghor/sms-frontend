import { type ClassValue, clsx } from 'clsx';
import type { CampaignStatus, SmsStatus } from '../types';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatDate(date: string | Date, opts?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric', ...opts,
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date) {
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(new Date(date));
}

export function formatPhone(phone: string) {
  return phone.replace(/(\+\d{3})(\d{2})(\d{3})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');
}

export function getInitials(firstName: string, lastName: string) {
  return `${firstName[0] ?? ''}${lastName[0] ?? ''}`.toUpperCase();
}

export function getDeliveryRate(sentCount: number, totalCount: number) {
  if (!totalCount) return 0;
  return Math.round((sentCount / totalCount) * 100);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Status styles ─────────────────────────────────────────────────────────────
export const campaignStatusConfig: Record<CampaignStatus, { label: string; classes: string; dot: string }> = {
  PENDING:   { label: 'En attente',  classes: 'bg-amber-50 text-amber-700 border border-amber-200',   dot: 'bg-amber-400' },
  RUNNING:   { label: 'En cours',    classes: 'bg-blue-50 text-blue-700 border border-blue-200',      dot: 'bg-blue-500' },
  COMPLETED: { label: 'Terminée',    classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200', dot: 'bg-emerald-500' },
  FAILED:    { label: 'Échouée',     classes: 'bg-red-50 text-red-600 border border-red-200',         dot: 'bg-red-500' },
  CANCELLED: { label: 'Annulée',     classes: 'bg-surface-100 text-surface-500 border border-surface-200', dot: 'bg-surface-400' },
};

export const smsStatusConfig: Record<SmsStatus, { label: string; classes: string }> = {
  QUEUED:      { label: 'En file',   classes: 'bg-amber-50 text-amber-700' },
  SENT:        { label: 'Envoyé',    classes: 'bg-blue-50 text-blue-700' },
  DELIVERED:   { label: 'Livré',     classes: 'bg-emerald-50 text-emerald-700' },
  FAILED:      { label: 'Échoué',    classes: 'bg-red-50 text-red-600' },
  UNDELIVERED: { label: 'Non livré', classes: 'bg-orange-50 text-orange-600' },
};

export const GROUP_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16',
];
