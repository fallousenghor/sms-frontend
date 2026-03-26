import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { cn } from '../../utils';
import type { PaginationMeta } from '../../types';

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={cn('animate-spin text-brand-600', className)}
      width={size} height={size}
      viewBox="0 0 24 24" fill="none"
    >
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.4 0 0 5.4 0 12h4z" />
    </svg>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
interface BadgeProps { children: ReactNode; className?: string; dot?: string }
export function Badge({ children, className, dot }: BadgeProps) {
  return (
    <span className={cn('badge', className)}>
      {dot && <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: dot }} />}
      {children}
    </span>
  );
}

// ── Pagination ────────────────────────────────────────────────────────────────
interface PaginationProps { meta: PaginationMeta; onPage: (p: number) => void }
export function Pagination({ meta, onPage }: PaginationProps) {
  if (meta.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-4 text-sm">
      <span className="text-surface-500 num">
        {((meta.page - 1) * meta.limit) + 1}–{Math.min(meta.page * meta.limit, meta.total)} sur {meta.total}
      </span>
      <div className="flex gap-1">
        <button
          className="btn-secondary btn-sm px-2 py-1.5 disabled:opacity-30"
          disabled={!meta.hasPrev}
          onClick={() => onPage(meta.page - 1)}
        >
          <ChevronLeft size={14} />
        </button>
        {Array.from({ length: Math.min(meta.totalPages, 5) }, (_, i) => {
          const page = i + 1;
          return (
            <button
              key={page}
              onClick={() => onPage(page)}
              className={cn(
                'btn-sm px-3 py-1.5',
                meta.page === page ? 'btn-primary' : 'btn-secondary'
              )}
            >
              {page}
            </button>
          );
        })}
        <button
          className="btn-secondary btn-sm px-2 py-1.5 disabled:opacity-30"
          disabled={!meta.hasNext}
          onClick={() => onPage(meta.page + 1)}
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────
export function Empty({ message = 'Aucun résultat', action }: { message?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center gap-3">
      <div className="w-14 h-14 rounded-2xl bg-surface-100 flex items-center justify-center">
        <Inbox size={24} className="text-surface-400" />
      </div>
      <p className="text-surface-500 text-sm">{message}</p>
      {action}
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  iconBg?: string;
  sub?: string;
  trend?: { value: number; label: string };
}
export function StatCard({ label, value, icon, iconBg = 'bg-brand-50', sub, trend }: StatCardProps) {
  return (
    <div className="card flex gap-4 items-start">
      <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', iconBg)}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-surface-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-surface-900 num mt-0.5">{value}</p>
        {sub && <p className="text-xs text-surface-400 mt-0.5">{sub}</p>}
        {trend && (
          <p className={cn('text-xs font-medium mt-1', trend.value >= 0 ? 'text-emerald-600' : 'text-red-500')}>
            {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}% {trend.label}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────
export function SkeletonRows({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="px-4 py-3.5 border-b border-surface-100">
              <div className="skeleton h-4 w-full" style={{ width: `${60 + Math.random() * 30}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ── Confirm dialog ────────────────────────────────────────────────────────────
import { Modal } from './Modal';
interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}
export function Confirm({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirmer', loading }: ConfirmProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading && <Spinner size={14} />} {confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-surface-600 text-sm">{message}</p>
    </Modal>
  );
}
