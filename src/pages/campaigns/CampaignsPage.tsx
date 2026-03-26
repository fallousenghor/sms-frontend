import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import {
  BarChart2, CheckCircle, XCircle, Play,
  ChevronRight, Download, Loader2, Eye,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { smsApi } from '../../api';
import { Badge, Empty, Pagination, SkeletonRows, Spinner } from '../../components/ui';
import {
  campaignStatusConfig, smsStatusConfig,
  formatDateTime, getDeliveryRate, downloadBlob,
} from '../../utils';
import type { CampaignStatus } from '../../types';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

// ── Campaigns List ────────────────────────────────────────────────────────────
export function CampaignsPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['campaigns', page, statusFilter],
    queryFn: () => smsApi.getCampaigns({
      page, limit: 15,
      status: statusFilter || undefined,
    }).then(r => r.data),
    refetchInterval: 10_000, // Auto-refresh every 10s for live status
    placeholderData: prev => prev,
  });

  const cancelMut = useMutation({
    mutationFn: (id: string) => smsApi.cancelCampaign(id),
    onSuccess: () => {
      toast.success('Campagne annulée');
      qc.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: () => toast.error("Impossible d'annuler"),
  });

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Campagnes</h1>
          <p className="text-surface-500 text-sm">{data?.meta.total ?? 0} campagne{(data?.meta.total ?? 0) > 1 ? 's' : ''}</p>
        </div>
        <a href="/sms" className="btn-primary">
          <Play size={14} /> Nouvelle campagne
        </a>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap">
        {(['', 'PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED'] as const).map(s => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
          >
            {s === '' ? 'Toutes' : campaignStatusConfig[s as CampaignStatus]?.label ?? s}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Campagne</th>
              <th>Statut</th>
              <th className="hidden md:table-cell">Progression</th>
              <th className="hidden lg:table-cell">Date</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <SkeletonRows rows={8} cols={5} />
            ) : !data?.data.length ? (
              <tr><td colSpan={5}>
                <Empty message="Aucune campagne trouvée" action={
                  <a href="/sms" className="btn-primary btn-sm">
                    <Play size={13} /> Créer une campagne
                  </a>
                } />
              </td></tr>
            ) : data.data.map(c => {
              const sc = campaignStatusConfig[c.status as CampaignStatus];
              const rate = getDeliveryRate(c.sentCount, c.totalCount);
              return (
                <tr key={c.id} className="cursor-pointer" onClick={() => navigate(`/campaigns/${c.id}`)}>
                  <td>
                    <p className="font-medium text-surface-900">{c.name}</p>
                    <p className="text-xs text-surface-400 mt-0.5 line-clamp-1 max-w-xs">
                      {c.message}
                    </p>
                  </td>
                  <td>
                    <Badge className={sc.classes} dot={sc.dot}>
                      {c.status === 'RUNNING' && <Loader2 size={10} className="animate-spin" />}
                      {sc.label}
                    </Badge>
                  </td>
                  <td className="hidden md:table-cell">
                    <div className="flex items-center gap-2 min-w-[120px]">
                      <div className="flex-1 bg-surface-200 rounded-full h-1.5">
                        <div
                          className="bg-brand-500 h-1.5 rounded-full transition-all"
                          style={{ width: `${rate}%` }}
                        />
                      </div>
                      <span className="text-xs num text-surface-600 shrink-0">{rate}%</span>
                    </div>
                    <p className="text-xs text-surface-400 mt-0.5 num">
                      {c.sentCount}/{c.totalCount} SMS
                    </p>
                  </td>
                  <td className="hidden lg:table-cell text-surface-500 text-xs">
                    {formatDateTime(c.createdAt)}
                  </td>
                  <td onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        className="btn-ghost p-1.5 text-surface-500"
                        onClick={() => navigate(`/campaigns/${c.id}`)}
                        title="Voir détails"
                      >
                        <Eye size={14} />
                      </button>
                      {c.status === 'PENDING' && (
                        <button
                          className="btn-ghost p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50"
                          onClick={() => cancelMut.mutate(c.id)}
                          disabled={cancelMut.isPending}
                          title="Annuler"
                        >
                          <XCircle size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {data?.meta && <Pagination meta={data.meta} onPage={setPage} />}
    </div>
  );
}

// ── Campaign Detail ───────────────────────────────────────────────────────────
export function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [logFilter, setLogFilter] = useState('');

  const { data: report, isLoading } = useQuery({
    queryKey: ['campaign-report', id],
    queryFn: () => smsApi.getDeliveryReport(id!).then(r => r.data.data),
    enabled: !!id,
    refetchInterval: (q) =>
      q.state.data?.campaign.status === 'RUNNING' ? 5000 : false,
  });

  const cancelMut = useMutation({
    mutationFn: () => smsApi.cancelCampaign(id!),
    onSuccess: () => {
      toast.success('Campagne annulée');
      qc.invalidateQueries({ queryKey: ['campaign-report', id] });
      qc.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });

  async function handleExport() {
    if (!report) return;
    const rows = [
      ['Prénom', 'Nom', 'Téléphone', 'Statut', 'Date envoi', 'Erreur'],
      ...report.logs.map(l => [
        l.client.firstName,
        l.client.lastName,
        l.client.phone,
        l.status,
        l.sentAt ? new Date(l.sentAt).toLocaleString('fr-FR') : '',
        l.errorMessage ?? '',
      ]),
    ];

    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    downloadBlob(blob, `rapport_${report.campaign.name}_${new Date().toISOString().split('T')[0]}.csv`);
    toast.success('Rapport exporté');
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner size={32} />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="text-center py-20">
        <p className="text-surface-500">Campagne introuvable</p>
        <button className="btn-secondary mt-4" onClick={() => navigate('/campaigns')}>
          Retour
        </button>
      </div>
    );
  }

  const { campaign, byStatus, logs } = report;
  const sc = campaignStatusConfig[campaign.status as CampaignStatus];
  const rate = getDeliveryRate(campaign.sentCount, campaign.totalCount);

  // Pie data
  const pieData = Object.entries(byStatus).map(([status, count]) => ({
    name: smsStatusConfig[status as keyof typeof smsStatusConfig]?.label ?? status,
    value: count,
  }));
  const pieColors = ['#10b981', '#0e95e2', '#f59e0b', '#ef4444', '#6b7280'];

  const filteredLogs = logFilter ? logs.filter(l => l.status === logFilter) : logs;

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <button onClick={() => navigate('/campaigns')} className="text-surface-500 hover:text-surface-700">
          Campagnes
        </button>
        <ChevronRight size={14} className="text-surface-400" />
        <span className="text-surface-900 font-medium">{campaign.name}</span>
      </div>

      {/* Campaign header */}
      <div className="card flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-xl font-bold text-surface-900">{campaign.name}</h1>
            <Badge className={sc.classes} dot={sc.dot}>
              {campaign.status === 'RUNNING' && <Loader2 size={10} className="animate-spin" />}
              {sc.label}
            </Badge>
          </div>
          <p className="text-sm text-surface-600 bg-surface-50 rounded-xl px-4 py-2 italic max-w-xl">
            "{campaign.message}"
          </p>
          <p className="text-xs text-surface-400 mt-2">{formatDateTime(campaign.createdAt)}</p>
        </div>
        <div className="flex gap-2">
          {campaign.status === 'PENDING' && (
            <button
              className="btn-danger btn-sm"
              onClick={() => cancelMut.mutate()}
              disabled={cancelMut.isPending}
            >
              {cancelMut.isPending ? <Spinner size={13} /> : <XCircle size={13} />}
              Annuler
            </button>
          )}
          <button className="btn-secondary btn-sm" onClick={handleExport}>
            <Download size={13} /> Exporter CSV
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: campaign.totalCount, icon: <BarChart2 size={18} className="text-brand-600" />, bg: 'bg-brand-50' },
          { label: 'Envoyés', value: campaign.sentCount, icon: <CheckCircle size={18} className="text-emerald-600" />, bg: 'bg-emerald-50' },
          { label: 'Échoués', value: campaign.failedCount, icon: <XCircle size={18} className="text-red-500" />, bg: 'bg-red-50' },
          { label: 'Taux livraison', value: `${rate}%`, icon: <BarChart2 size={18} className="text-purple-600" />, bg: 'bg-purple-50' },
        ].map(s => (
          <div key={s.label} className="card flex gap-3 items-center">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
              {s.icon}
            </div>
            <div>
              <p className="text-xs text-surface-500">{s.label}</p>
              <p className="text-xl font-bold num">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="card">
        <div className="flex justify-between text-sm mb-2">
          <span className="font-medium text-surface-700">Progression</span>
          <span className="num text-brand-600 font-bold">{rate}%</span>
        </div>
        <div className="h-3 bg-surface-200 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 bg-gradient-to-r from-brand-500 to-brand-400"
            style={{ width: `${rate}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-surface-400 mt-1.5 num">
          <span>{campaign.sentCount} envoyés</span>
          <span>{campaign.failedCount} échoués</span>
          <span>{campaign.totalCount - campaign.sentCount - campaign.failedCount} en attente</span>
        </div>
      </div>

      {/* Pie + Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pie */}
        <div className="card">
          <h2 className="font-semibold text-sm text-surface-900 mb-3">Répartition par statut</h2>
          {pieData.length === 0 ? (
            <Empty message="Aucun log disponible" />
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3}>
                    {pieData.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e2e8f0' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-1">
                {pieData.map((d, i) => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: pieColors[i % pieColors.length] }} />
                      <span className="text-surface-600">{d.name}</span>
                    </div>
                    <span className="num font-semibold">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Logs table */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <h2 className="font-semibold text-sm text-surface-900">Logs d'envoi ({filteredLogs.length})</h2>
            <div className="flex gap-1 flex-wrap">
              {(['', 'SENT', 'FAILED', 'DELIVERED'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setLogFilter(s)}
                  className={`btn-sm text-xs ${logFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                >
                  {s === '' ? 'Tous' : smsStatusConfig[s as keyof typeof smsStatusConfig]?.label ?? s}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {filteredLogs.length === 0 ? (
              <Empty message="Aucun log" />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Téléphone</th>
                    <th>Statut</th>
                    <th className="hidden sm:table-cell">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map(log => {
                    const ss = smsStatusConfig[log.status as keyof typeof smsStatusConfig];
                    return (
                      <tr key={log.id}>
                        <td>
                          <p className="font-medium text-surface-900 text-xs">
                            {log.client.firstName} {log.client.lastName}
                          </p>
                        </td>
                        <td className="num text-xs text-surface-600">{log.client.phone}</td>
                        <td>
                          <Badge className={ss?.classes ?? 'bg-surface-100 text-surface-600'}>
                            {ss?.label ?? log.status}
                          </Badge>
                          {log.errorMessage && (
                            <p className="text-[10px] text-red-500 mt-0.5">{log.errorMessage}</p>
                          )}
                        </td>
                        <td className="hidden sm:table-cell text-xs text-surface-400">
                          {log.sentAt ? formatDateTime(log.sentAt) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
